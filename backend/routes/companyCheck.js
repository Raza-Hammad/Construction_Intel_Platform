const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { checkCompany } = require('../services/opencorporatesService');

// Rate limit: 10 requests per minute per IP
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: 'Too many requests, please try again later.' }
});

router.get('/', limiter, async (req, res) => {
  try {
    const { name, jurisdiction } = req.query;
    if (!name) {
      return res.status(400).json({ error: 'Company name is required' });
    }
    const result = await checkCompany(name, jurisdiction);
    res.json(result);
  } catch (error) {
    if (error.message === 'Company verification service unavailable') {
      res.status(503).json({ error: error.message });
    } else {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
});

module.exports = router;
