const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const OTP_EXPIRY_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_SECONDS = 60;

// crypto.randomInt uses the operating system's secure random generator.
// (Math.random() is predictable and must never be used for OTPs.)
const generateOtp = () => crypto.randomInt(100000, 1000000).toString();

// Creates a new OTP and returns:
//   otp    -> the plain code, ONLY for emailing it (never save or log this)
//   fields -> what we store in MongoDB (the hash, never the plain code)
const createOtp = async () => {
  const otp = generateOtp();
  const hash = await bcrypt.hash(otp, 10);

  return {
    otp,
    fields: {
      emailVerificationOtp: hash,
      emailVerificationExpires: new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000),
      emailVerificationAttempts: 0,
      emailVerificationLastSentAt: new Date(),
    },
  };
};

module.exports = {
  OTP_EXPIRY_MINUTES,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS,
  createOtp,
};