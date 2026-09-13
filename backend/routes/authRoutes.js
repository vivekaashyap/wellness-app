// routes/authRoutes.js
const express = require('express');
const router = express.Router();
const { registerUser, loginUser } = require('../controllers/authController');
const { registerValidation, loginValidation } = require('../middleware/validateMiddleware');

router.post('/register', registerValidation, registerUser);
router.post('/login', loginValidation, loginUser);

// Logout is stateless with JWT: the client simply discards the token.
// This endpoint exists for a consistent API surface / future token-blacklisting.
router.post('/logout', (req, res) => {
  res.status(200).json({ success: true, message: 'Logged out. Please discard your token on the client.' });
});

module.exports = router;
