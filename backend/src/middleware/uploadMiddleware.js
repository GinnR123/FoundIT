const multer = require('multer');

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.');
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  }
});

const createImageUploadHandler = ({ required = true } = {}) => (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: 'File too large. Maximum allowed size is 5 MB.' });
        }
        return res.status(400).json({ error: `Upload error: ${err.message}` });
      }
      return res.status(err.status || 400).json({ error: err.message || 'Invalid image upload.' });
    }

    if (required && !req.file) {
      return res.status(400).json({ error: 'No image file provided. Expected form field "image".' });
    }

    next();
  });
};

const handleImageUpload = createImageUploadHandler({ required: true });
const handleOptionalImageUpload = createImageUploadHandler({ required: false });

module.exports = {
  handleImageUpload,
  handleOptionalImageUpload,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES
};
