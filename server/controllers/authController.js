const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendOtpEmail } = require('../utils/sendEmail');
const {
  OTP_EXPIRY_MINUTES,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS,
  createOtp,
} = require('../utils/otp');

// Only Air University student emails may register
const STUDENT_EMAIL_DOMAIN = '@students.au.edu.pk';

// The OTP fields are hidden by default, so queries must ask for them explicitly
const OTP_SELECT =
  '+emailVerificationOtp +emailVerificationExpires +emailVerificationAttempts +emailVerificationLastSentAt';

// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    const { name, email, password, studentId, department } = req.body;

    // 1. Check required fields
    if (!name || !email || !password || !studentId) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password and student ID are required',
      });
    }

    // 2. Make sure values are text (stops odd inputs like objects or arrays)
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      typeof studentId !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password and student ID must be text',
      });
    }

    // 3. Clean up the values
    const cleanEmail = email.trim().toLowerCase();
    const cleanStudentId = studentId.trim();

    if (!cleanStudentId) {
      return res.status(400).json({
        success: false,
        message: 'Student ID cannot be empty',
      });
    }

    // 4. Email checks: valid format AND Air University student domain
    const emailPattern = /^\S+@\S+\.\S+$/;

    if (!emailPattern.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address',
      });
    }

    if (!cleanEmail.endsWith(STUDENT_EMAIL_DOMAIN)) {
      return res.status(400).json({
        success: false,
        message: `Please use your Air University student email (${STUDENT_EMAIL_DOMAIN})`,
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
    }

    // 5. Check whether the email or student ID is already registered
    const existingUser = await User.findOne({
      $or: [{ email: cleanEmail }, { studentId: cleanStudentId }],
    });

    if (existingUser) {
      const field = existingUser.email === cleanEmail ? 'email' : 'student ID';
      return res.status(409).json({
        success: false,
        message: `An account with this ${field} already exists`,
      });
    }

    // 6. Hash the password (10 = how many rounds of hashing)
    const hashedPassword = await bcrypt.hash(password, 10);

    // 7. Create the verification OTP (we store only its hash)
    const { otp, fields: otpFields } = await createOtp();

    // 8. Create the user. Role and isVerified are set here in code and are
    //    NOT read from req.body, so signup can only create an unverified student.
    const user = await User.create({
      name,
      email: cleanEmail,
      password: hashedPassword,
      studentId: cleanStudentId,
      department,
      role: 'student',
      isVerified: false,
      ...otpFields,
    });

    // 9. Email the plain OTP. If sending fails, the account still exists and
    //    the student can use /resend-otp, so we don't delete anything.
    let emailSent = true;
    try {
      await sendOtpEmail({
        to: user.email,
        name: user.name,
        otp,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
      });
    } catch (emailError) {
      emailSent = false;
      // Log only the error message. Never log the OTP.
      console.error('Send OTP email failed:', emailError.message);
    }

    // 10. Send back safe information only (no password, no OTP)
    return res.status(201).json({
      success: true,
      message: emailSent
        ? 'Account created successfully. We sent a verification code to your email'
        : 'Account created, but we could not send the verification email. Please request a new code',
      emailSent,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        studentId: user.studentId,
        department: user.department,
        isVerified: user.isVerified,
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

    // Duplicate caught by MongoDB's unique index
    // (covers two signups arriving at the same moment)
    if (error.code === 11000) {
      const field = error.keyPattern && error.keyPattern.studentId ? 'student ID' : 'email';
      return res.status(409).json({
        success: false,
        message: `An account with this ${field} already exists`,
      });
    }

    console.error('Register error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

// @route   POST /api/auth/verify-email
// @access  Public
const verifyEmail = async (req, res) => {
  try {
    const { email, otp } = req.body;

    // 1. Check fields. otp may arrive as text ("123456") or a number (123456).
    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Email and verification code are required',
      });
    }

    if (typeof email !== 'string' || (typeof otp !== 'string' && typeof otp !== 'number')) {
      return res.status(400).json({
        success: false,
        message: 'Email and verification code must be text',
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = String(otp).trim();

    if (!/^\d{6}$/.test(cleanOtp)) {
      return res.status(400).json({
        success: false,
        message: 'Verification code must be 6 digits',
      });
    }

    // 2. Find the user together with the hidden OTP fields
    const user = await User.findOne({ email: cleanEmail }).select(OTP_SELECT);

    // Same message for an unknown email as for a wrong code
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code',
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        success: false,
        message: 'Email is already verified. Please log in',
      });
    }

    // 3. Is there an active OTP?
    if (!user.emailVerificationOtp || !user.emailVerificationExpires) {
      return res.status(400).json({
        success: false,
        message: 'No active verification code. Please request a new one',
      });
    }

    // 4. Expired?
    if (user.emailVerificationExpires < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired. Please request a new one',
      });
    }

    // 5. Already used up all attempts?
    if ((user.emailVerificationAttempts || 0) >= OTP_MAX_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        message: 'Too many incorrect attempts. Please request a new code',
      });
    }

    // 6. Count this attempt BEFORE checking the code. The update is atomic, so
    //    two requests sent at the same moment cannot sneak past the limit.
    const attemptRecord = await User.findOneAndUpdate(
      { _id: user._id, emailVerificationAttempts: { $lt: OTP_MAX_ATTEMPTS } },
      { $inc: { emailVerificationAttempts: 1 } },
      { new: true }
    ).select('+emailVerificationAttempts');

    if (!attemptRecord) {
      return res.status(429).json({
        success: false,
        message: 'Too many incorrect attempts. Please request a new code',
      });
    }

    // 7. Compare the typed code with the stored hash
    const isMatch = await bcrypt.compare(cleanOtp, user.emailVerificationOtp);

    if (!isMatch) {
      const remaining = OTP_MAX_ATTEMPTS - attemptRecord.emailVerificationAttempts;

      if (remaining <= 0) {
        return res.status(429).json({
          success: false,
          message: 'Too many incorrect attempts. Please request a new code',
        });
      }

      return res.status(400).json({
        success: false,
        message: `Invalid verification code. ${remaining} attempt(s) remaining`,
      });
    }

    // 8. Correct code: verify the user and delete all OTP data
    await User.updateOne(
      { _id: user._id },
      {
        $set: { isVerified: true },
        $unset: {
          emailVerificationOtp: '',
          emailVerificationExpires: '',
          emailVerificationAttempts: '',
          emailVerificationLastSentAt: '',
        },
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Email verified successfully. You can now log in',
    });
  } catch (error) {
    console.error('Verify email error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

// @route   POST /api/auth/resend-otp
// @access  Public
const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required',
      });
    }

    if (typeof email !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Email must be text',
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Same reply whether or not the email exists, so this endpoint can't be
    // used to discover which emails are registered.
    const genericReply = {
      success: true,
      message: 'If this email belongs to an unverified account, a new verification code has been sent',
    };

    const user = await User.findOne({ email: cleanEmail }).select(OTP_SELECT);

    if (!user || user.isVerified || !user.isActive) {
      return res.status(200).json(genericReply);
    }

    // 1. Quick cooldown check, to give a helpful "wait N seconds" message
    if (user.emailVerificationLastSentAt) {
      const secondsSinceLast = (Date.now() - user.emailVerificationLastSentAt.getTime()) / 1000;

      if (secondsSinceLast < OTP_RESEND_COOLDOWN_SECONDS) {
        const wait = Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - secondsSinceLast);
        res.set('Retry-After', String(wait));
        return res.status(429).json({
          success: false,
          message: `Please wait ${wait} seconds before requesting a new code`,
          retryAfter: wait,
        });
      }
    }

    // 2. Make a new OTP (this replaces the old one and resets the attempts)
    const { otp, fields } = await createOtp();

    // 3. Save it only if the cooldown has really passed. The condition is part
    //    of the update itself, so two simultaneous requests can't both succeed.
    const cooldownCutoff = new Date(Date.now() - OTP_RESEND_COOLDOWN_SECONDS * 1000);

    const updated = await User.findOneAndUpdate(
      {
        _id: user._id,
        $or: [
          { emailVerificationLastSentAt: { $exists: false } },
          { emailVerificationLastSentAt: null },
          { emailVerificationLastSentAt: { $lte: cooldownCutoff } },
        ],
      },
      { $set: fields }
    );

    if (!updated) {
      return res.status(429).json({
        success: false,
        message: 'Please wait a moment before requesting a new code',
      });
    }

    // 4. Email the plain OTP
    try {
      await sendOtpEmail({
        to: user.email,
        name: user.name,
        otp,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
      });
    } catch (emailError) {
      console.error('Send OTP email failed:', emailError.message);
      return res.status(500).json({
        success: false,
        message: 'We could not send the verification email. Please try again shortly',
      });
    }

    return res.status(200).json(genericReply);
  } catch (error) {
    console.error('Resend OTP error:', error);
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

    // 8. Block unverified accounts (also only after the password is correct)
    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: 'Email verification required. Please verify your email before logging in',
      });
    }

    // 9. Create the token. The payload holds the user's id and role only.
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    // 10. Send back the token and safe user information (no password)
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
        isVerified: user.isVerified,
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

module.exports = { register, login, verifyEmail, resendOtp };