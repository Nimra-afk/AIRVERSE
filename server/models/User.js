const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },

    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // hidden from query results unless explicitly requested
    },

    role: {
      type: String,
      enum: {
        values: ['student', 'organizer', 'admin'],
        message: '{VALUE} is not a valid role',
      },
      default: 'student',
    },

    studentId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true, // lets many users (admins/organizers) have no studentId
      required: [
        function () {
          return this.role === 'student';
        },
        'Student ID is required for students',
      ],
    },

    department: {
      type: String,
      trim: true,
    },

    isVerified: {
      type: Boolean,
      default: false, // becomes true after the email OTP is verified
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // --- Email verification (OTP) data. All hidden by default. ---
    emailVerificationOtp: {
      type: String, // bcrypt HASH of the OTP, never the plain code
      select: false,
    },
    emailVerificationExpires: {
      type: Date,
      select: false,
    },
    emailVerificationAttempts: {
      type: Number, // wrong guesses so far
      select: false,
    },
    emailVerificationLastSentAt: {
      type: Date, // used for the 60-second resend cooldown
      select: false,
    },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

module.exports = mongoose.model('User', userSchema);