const express = require('express');
const router = express.Router();
const authService = require('../services/authService');
const { validate } = require('../middleware/validate');

router.post('/register', validate(['full_name', 'email', 'password']), async (req, res, next) => {
  try {
    const user = await authService.register(req.body);
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
});

router.post('/login', validate(['email', 'password']), async (req, res, next) => {
  try {
    const user = await authService.login(req.body);
    res.status(200).json(user);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
