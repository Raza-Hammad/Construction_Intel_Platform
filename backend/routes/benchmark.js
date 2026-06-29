const express = require('express');
const router = express.Router();
const { getBenchmark } = require('../services/corelogicService');

router.post('/', async (req, res) => {
  try {
    const { zipCode, squareFootage, projectType } = req.body;
    const benchmark = await getBenchmark(zipCode, squareFootage, projectType);
    res.json(benchmark);
  } catch (error) {
    // Requirements: Never return a 500 from this endpoint
    res.json({ available: false });
  }
});

module.exports = router;
