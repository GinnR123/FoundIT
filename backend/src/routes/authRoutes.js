const express = require('express');
const router = express.Router();
const authService = require('../services/authService');
const { validate } = require('../middleware/validate');

router.post('/register', validate(['full_name', 'email', 'password', 'policyVersion']), async (req, res, next) => {
  try {
    const data = await authService.register(req.body);
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/login', validate(['email', 'password']), async (req, res, next) => {
  try {
    const data = await authService.login(req.body);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/google', validate(['idToken']), async (req, res, next) => {
  try {
    const data = await authService.googleLogin(req.body);
    res.status(data.requiresPolicyAcceptance ? 400 : 200).json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
