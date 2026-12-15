const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    const { name, email, password, studentId, department } = req.body;

    // 1. Check required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email and password are required',
      });
    }

    // 2. Make sure values are text (stops odd inputs like objects or arrays)
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Name, email and password must be text',
      });
    }

    // 3. Basic email and password checks
    const cleanEmail = email.trim().toLowerCase();
    const emailPattern = /^\S+@\S+\.\S+$/;

    if (!emailPattern.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
    }

    // 4. Check whether this email is already registered
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    // 5. Hash the password (10 = how many rounds of hashing)
    const hashedPassword = await bcrypt.hash(password, 10);

    // 6. Create the user. Role is NOT read from req.body, so signup
    //    can only ever create a student.
    const user = await User.create({
      name,
      email: cleanEmail,
      password: hashedPassword,
      studentId,
      department,
      role: 'student',
    });

    // 7. Send back safe information only (no password)
    return res.status(201).json({
      success: true,
      message: 'Account created successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        studentId: user.studentId,
        department: user.department,
      },
    });
  } catch (error) {
    // Mongoose validation errors (e.g. a rule in User.js failed)
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', '),
      });
    }

    // Duplicate email caught by MongoDB's unique index
    // (covers two signups arriving at the same moment)
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    console.error('Register error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Check both fields were sent
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    // 2. Make sure values are text (blocks object tricks like {"$ne": null})
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Email and password must be text',
      });
    }

    // 3. Make sure the server is configured with a JWT secret
    if (!process.env.JWT_SECRET) {
      console.error('Login error: JWT_SECRET is missing from .env');
      return res.status(500).json({
        success: false,
        message: 'Server error. Please try again later',
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // 4. Find the user. The password is hidden by default (select: false),
    //    so we ask for it explicitly with '+password'.
    const user = await User.findOne({ email: cleanEmail }).select('+password');

    // 5. Same generic message whether the email or the password is wrong,
    //    so attackers can't find out which emails are registered.
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // 6. Compare the typed password with the stored hash
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // 7. Block deactivated accounts (checked after the password is correct)
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This account has been deactivated. Please contact an administrator',
      });
    }

    // 8. Create the token. The payload holds the user's id and role only.
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    // 9. Send back the token and safe user information (no password)
    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        studentId: user.studentId,
        department: user.department,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

module.exports = { register, login };