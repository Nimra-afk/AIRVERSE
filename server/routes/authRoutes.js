const express = require('express');
const {
  register,
  login,
  verifyEmail,
  resendOtp,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/verify-email', verifyEmail);
router.post('/resend-otp', resendOtp);

// TEMPORARY test route: proves the auth middleware works
// @route   GET /api/auth/me
// @access  Private (any logged-in, active user)
router.get('/me', protect, (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

module.exports = router;