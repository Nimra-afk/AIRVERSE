const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protects a route: only requests with a valid token from an active user get through.
const protect = async (req, res, next) => {
  try {
    // 1. Read the Authorization header. Expected format: "Bearer <token>"
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. Please log in',
      });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. Please log in',
      });
    }

    // 2. Make sure the server is configured with a JWT secret
    if (!process.env.JWT_SECRET) {
      console.error('Auth middleware error: JWT_SECRET is missing from .env');
      return res.status(500).json({
        success: false,
        message: 'Server error. Please try again later',
      });
    }

    // 3. Verify the token (checks the signature and the expiry time)
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      const message =
        error.name === 'TokenExpiredError'
          ? 'Session expired. Please log in again'
          : 'Invalid token. Please log in again';

      return res.status(401).json({ success: false, message });
    }

    // 4. Find the user from the id stored in the token
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. User no longer exists',
      });
    }

    // 5. Block deactivated accounts, even if their token is still valid
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This account has been deactivated. Please contact an administrator',
      });
    }

    // 6. Attach safe user info only (no password) for later middleware and controllers
    req.user = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      studentId: user.studentId,
      department: user.department,
    };

    next(); // continue to the next middleware or controller
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

module.exports = { protect };