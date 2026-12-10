// Middleware to check required fields and custom validations in request body
const validate = (requiredFields = []) => {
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

    const { type, email, latitude, longitude, area_type } = req.body;

    if (type && !['LOST', 'FOUND'].includes(type)) {
      return res.status(400).json({ error: "Invalid type. Must be 'LOST' or 'FOUND'" });
    }

    if (area_type && !['ACADEMIC', 'DINING', 'RECREATION', 'OUTDOOR', 'OTHER'].includes(area_type)) {
      return res.status(400).json({ error: 'Invalid area type.' });
    }

    if (email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ error: 'Invalid email format' });
      }
    }

    if (latitude !== undefined && latitude !== null && latitude !== '') {
      const lat = Number(latitude);
      if (isNaN(lat) || lat < -90 || lat > 90) {
        return res.status(400).json({ error: 'Latitude must be a number between -90 and 90' });
      }
    }

    if (longitude !== undefined && longitude !== null && longitude !== '') {
      const lng = Number(longitude);
      if (isNaN(lng) || lng < -180 || lng > 180) {
        return res.status(400).json({ error: 'Longitude must be a number between -180 and 180' });
      }
    }

    next();
  };
};

module.exports = { validate };
