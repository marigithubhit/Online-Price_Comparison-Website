// src/routes/products.js
const express = require('express');
const router = express.Router();
const serpApiService = require('../services/serpApiService'); // Adjust path if needed

// GET /api/products/search?q=iphone+15
router.get('/search', async (req, res) => {
  const query = req.query.q;

  if (!query) {
    return res.status(400).json({ message: 'Missing search query parameter: q' });
  }

  try {
    const results = await serpApiService.searchAllPlatforms(query);
    res.json({ products: results });
  } catch (error) {
    console.error('Search failed:', error.message);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
