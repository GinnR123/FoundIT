const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { PassThrough } = require('node:stream');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key';

const app = require('../src/server');
const cloudinaryService = require('../src/services/cloudinaryService');
const aiVisionService = require('../src/services/aiVisionService');

const makeAuthToken = () =>
  jwt.sign({ id: 1, email: 'alex@example.com', role: 'USER', full_name: 'Alex Rivera' }, process.env.JWT_SECRET);

const sendMultipart = (port, { path, token, fieldName = 'image', fileBuffer, filename, mimeType }) =>
  new Promise((resolve, reject) => {
    const boundary = '----FoundItTestBoundary' + Date.now();
    const parts = [];

    if (fileBuffer) {
      parts.push(
        Buffer.from(
          `--${boundary}\r\n` +
            `Content-Disposition: form-data; name="${fieldName}"; filename="${filename || 'test.jpg'}"\r\n` +
            `Content-Type: ${mimeType || 'image/jpeg'}\r\n\r\n`
        ),
        fileBuffer,
        Buffer.from('\r\n')
      );
    }

    parts.push(Buffer.from(`--${boundary}--\r\n`));
    const body = Buffer.concat(parts);

    const headers = {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Content-Length': body.length
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const req = http.request(
      { hostname: '127.0.0.1', port, path, method: 'POST', headers },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          resolve({ status: res.statusCode, body: JSON.parse(text) });
        });
      }
    );

    req.on('error', reject);
    req.write(body);
    req.end();
  });

test('Feature 4 & 5: Cloudinary uploads and AI image scanning', async (t) => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const token = makeAuthToken();

  t.after(() => server.close());

  await t.test('POST /api/uploads/image rejects unauthenticated requests with 401', async () => {
    const res = await sendMultipart(port, {
      path: '/api/uploads/image',
      fileBuffer: Buffer.from('fake-jpeg-bytes'),
      filename: 'item.jpg',
      mimeType: 'image/jpeg'
    });
    assert.equal(res.status, 401);
    assert.equal(typeof res.body.error, 'string');
  });

  await t.test('POST /api/uploads/image rejects disallowed MIME types with 400', async () => {
    const res = await sendMultipart(port, {
      path: '/api/uploads/image',
      token,
      fileBuffer: Buffer.from('%PDF-1.4 fake pdf'),
      filename: 'document.pdf',
      mimeType: 'application/pdf'
    });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /invalid file type/i);
  });

  await t.test('POST /api/uploads/image rejects files larger than 5 MB with 400', async () => {
    const oversizedBuffer = Buffer.alloc(5 * 1024 * 1024 + 1024, 0xff);
    const res = await sendMultipart(port, {
      path: '/api/uploads/image',
      token,
      fileBuffer: oversizedBuffer,
      filename: 'huge.png',
      mimeType: 'image/png'
    });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /5 mb/i);
  });

  await t.test('cloudinaryService.uploadImageBuffer streams buffer and returns image_url and image_public_id', async () => {
    let capturedOptions = null;
    let capturedBytes = null;

    const mockCloudinary = {
      uploader: {
        upload_stream: (opts, cb) => {
          capturedOptions = opts;
          const stream = new PassThrough();
          const chunks = [];
          stream.on('data', (c) => chunks.push(c));
          stream.on('finish', () => {
            capturedBytes = Buffer.concat(chunks);
            cb(null, {
              secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/foundit/items/abc123.webp',
              public_id: 'foundit/items/abc123'
            });
          });
          return stream;
        }
      }
    };

    const sampleBuffer = Buffer.from('sample-webp-image');
    const result = await cloudinaryService.uploadImageBuffer(sampleBuffer, {
      cloudinaryClient: mockCloudinary
    });

    assert.equal(capturedOptions.folder, 'foundit/items');
    assert.deepEqual(capturedBytes, sampleBuffer);
    assert.deepEqual(result, {
      image_url: 'https://res.cloudinary.com/demo/image/upload/v1/foundit/items/abc123.webp',
      image_public_id: 'foundit/items/abc123'
    });
  });

  await t.test('POST /api/uploads/image returns 503 when Cloudinary env vars are missing', async () => {
    const prevName = process.env.CLOUDINARY_CLOUD_NAME;
    const prevKey = process.env.CLOUDINARY_API_KEY;
    const prevSecret = process.env.CLOUDINARY_API_SECRET;
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;

    try {
      const res = await sendMultipart(port, {
        path: '/api/uploads/image',
        token,
        fileBuffer: Buffer.from('valid-webp-bytes'),
        filename: 'wallet.webp',
        mimeType: 'image/webp'
      });
      assert.equal(res.status, 503);
      assert.match(res.body.error, /not configured/i);
    } finally {
      if (prevName !== undefined) process.env.CLOUDINARY_CLOUD_NAME = prevName;
      if (prevKey !== undefined) process.env.CLOUDINARY_API_KEY = prevKey;
      if (prevSecret !== undefined) process.env.CLOUDINARY_API_SECRET = prevSecret;
    }
  });

  await t.test('aiVisionService parses flagged sensitive items cleanly', async () => {
    const mockGemini = {
      models: {
        generateContent: async () => ({
          text: JSON.stringify({
            flagged: true,
            reasons: ['Student ID card number and full name are visible']
          })
        })
      }
    };

    const result = await aiVisionService.scanImageForSensitiveData(
      Buffer.from('fake-id-photo'),
      'image/jpeg',
      { aiClient: mockGemini }
    );

    assert.equal(result.flagged, true);
    assert.deepEqual(result.reasons, ['Student ID card number and full name are visible']);
    assert.equal(result.scan_unavailable, false);
    assert.equal(result.disclaimer, aiVisionService.SCAN_DISCLAIMER);
  });

  await t.test('aiVisionService falls back safely when Gemini fails or returns malformed JSON', async () => {
    const failingGemini = {
      models: {
        generateContent: async () => {
          throw new Error('503 Service Unavailable');
        }
      }
    };

    const fallbackFromError = await aiVisionService.scanImageForSensitiveData(
      Buffer.from('fake-photo'),
      'image/png',
      { aiClient: failingGemini }
    );

    assert.deepEqual(fallbackFromError, {
      flagged: false,
      reasons: [],
      scan_unavailable: true,
      disclaimer: aiVisionService.SCAN_DISCLAIMER
    });

    const malformedGemini = {
      models: {
        generateContent: async () => ({ text: 'not-valid-json' })
      }
    };

    const fallbackFromParse = await aiVisionService.scanImageForSensitiveData(
      Buffer.from('fake-photo'),
      'image/png',
      { aiClient: malformedGemini }
    );

    assert.equal(fallbackFromParse.scan_unavailable, true);
    assert.equal(fallbackFromParse.flagged, false);
  });

  await t.test('POST /api/ai/scan-image returns 200 safe fallback when GEMINI_API_KEY is unset', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const res = await sendMultipart(port, {
        path: '/api/ai/scan-image',
        token,
        fileBuffer: Buffer.from('fake-photo'),
        filename: 'bottle.jpg',
        mimeType: 'image/jpeg'
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.flagged, false);
      assert.deepEqual(res.body.reasons, []);
      assert.equal(res.body.scan_unavailable, true);
      assert.equal(typeof res.body.disclaimer, 'string');
    } finally {
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    }
  });
});