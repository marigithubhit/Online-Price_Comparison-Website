const express = require('express');
const router = express.Router();

// Example: Get all users
router.get('/', (req, res) => {
  // TODO: Fetch users from DB
  res.json({ message: 'Get all users endpoint works!' });
});

// Example: Get user profile
router.get('/profile', (req, res) => {
  // TODO: Get logged-in user's profile
  res.json({ message: 'User profile endpoint works!' });
});

module.exports = router;
