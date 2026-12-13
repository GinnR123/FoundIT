const { GoogleGenAI, Type } = require('@google/genai');

const SCAN_DISCLAIMER =
  'Automated scanning can miss sensitive information and does not guarantee privacy. Please review your photo before submitting.';

const GEMINI_MODELS = process.env.GEMINI_MODEL
  ? [process.env.GEMINI_MODEL, 'gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.8-flash']
  : ['gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.8-flash'];
const GEMINI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS) || 12000;

let defaultClient = null;
const getGeminiClient = () => {
  if (!process.env.GEMINI_API_KEY) return null;
  if (!defaultClient) {
    defaultClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return defaultClient;
};

const safeFallbackResult = () => ({
  flagged: false,
  reasons: [],
  scan_unavailable: true,
  disclaimer: SCAN_DISCLAIMER
});

const callGeminiVisionWithTimeout = async (aiClient, model, contents) => {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new Error(`Gemini vision request timed out (${model})`)),
      GEMINI_TIMEOUT_MS
    );
    if (timeoutId.unref) timeoutId.unref();
  });

  try {
    return await Promise.race([
      aiClient.models.generateContent({
        model,
        contents,
        config: {
          temperature: 0.1,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              flagged: {
                type: Type.BOOLEAN,
                description:
                  'True if the photo visibly exposes sensitive personal data (IDs, licenses, passports, home addresses, financial cards, or personal documents).'
              },
              reasons: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Short human-readable reasons describing each detected sensitive item; empty array when flagged is false.'
              }
            },
            required: ['flagged', 'reasons']
          }
        }
      }),
      timeoutPromise
    ]);
  } finally {
    clearTimeout(timeoutId);
  }
};

const scanImageForSensitiveData = async (buffer, mimeType, options = {}) => {
  if (!buffer || !Buffer.isBuffer(buffer) || !mimeType) {
    return safeFallbackResult();
  }

  const aiClient = options.aiClient !== undefined ? options.aiClient : getGeminiClient();
  if (!aiClient) {
    return safeFallbackResult();
  }

  const prompt = [
    'You are a privacy safety scanner for FoundIt, a community Lost & Found platform.',
    'Inspect the uploaded image to check whether it visibly exposes sensitive personal information (PII) that should not be posted publicly.',
    'Flag the image (flagged: true) ONLY if you detect clear visual evidence of:',
    '- Personal identity cards, national/government IDs, driver\'s licenses, or passports',
    '- Credit/debit cards, bank cards, or financial account numbers',
    '- Visible home/residential street addresses or private contact details on labels/envelopes',
    '- Confidential personal, medical, or work-related documents',
    'Do NOT flag ordinary lost/found items (backpacks, keys, water bottles, electronics, clothing, pets) unless sensitive documents/cards/addresses are visibly exposed.',
    'If flagged is false, return an empty array [] for reasons.'
  ].join('\n');

  const contents = [
    prompt,
    {
      inlineData: {
        data: buffer.toString('base64'),
        mimeType
      }
    }
  ];

  let response = null;
  let lastError = null;

  for (const model of GEMINI_MODELS) {
    try {
      response = await callGeminiVisionWithTimeout(aiClient, model, contents);
      break;
    } catch (err) {
      lastError = err;
      console.warn(`[aiVisionService] Model ${model} failed (${err.message}), trying next fallback...`);
    }
  }

  if (!response) {
    console.warn('[aiVisionService] All Gemini vision models failed:', lastError?.message);
    return safeFallbackResult();
  }

  try {
    const rawText = typeof response?.text === 'function' ? response.text() : response?.text;
    if (!rawText) {
      return safeFallbackResult();
    }

    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed.flagged !== 'boolean' || !Array.isArray(parsed.reasons)) {
      return safeFallbackResult();
    }

    const cleanReasons = parsed.reasons
      .filter((r) => typeof r === 'string' && r.trim().length > 0)
      .map((r) => r.trim());

    const flagged = parsed.flagged && cleanReasons.length > 0 ? true : parsed.flagged;

    return {
      flagged,
      reasons: flagged ? cleanReasons : [],
      scan_unavailable: false,
      disclaimer: SCAN_DISCLAIMER
    };
  } catch (err) {
    console.warn('[aiVisionService] Failed to parse Gemini vision response:', err.message);
    return safeFallbackResult();
  }
};

module.exports = {
  scanImageForSensitiveData,
  SCAN_DISCLAIMER
};
