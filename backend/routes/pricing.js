const express = require('express');
const router = express.Router();
const { getBatchPricing } = require('../services/craftsmanService');

router.post('/batch', async (req, res) => {
  try {
    const { items, zipCode } = req.body;
    if (!items || !zipCode) {
      return res.status(400).json({ error: 'Missing items or zipCode' });
    }
    const pricing = await getBatchPricing(items, zipCode);
    res.json({ success: true, pricing });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Pricing service failed' });
  }
});

module.exports = router;
