// Middleware to check required fields in request body
const validate = (requiredFields) => {
  return (req, res, next) => {
    const missing = requiredFields.filter(field => {
      const val = req.body[field];
      return val === undefined || val === null || val === '';
    });

    if (missing.length > 0) {
      return res.status(400).json({
        error: `Missing required field(s): ${missing.join(', ')}`
      });
    }

    next();
  };
};

module.exports = { validate };
