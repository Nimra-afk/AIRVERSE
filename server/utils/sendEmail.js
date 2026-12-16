const nodemailer = require('nodemailer');

let transporter; // created once, on first use

const getTransporter = () => {
  if (transporter) return transporter;

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
    throw new Error('SMTP settings are missing in .env');
  }

  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  return transporter;
};

// A name typed by a user could contain HTML, so we escape it before putting it in the email
const escapeHtml = (text) =>
  String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const sendOtpEmail = async ({ to, name, otp, expiresInMinutes }) => {
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  const safeName = escapeHtml(name);

  await getTransporter().sendMail({
    from,
    to,
    subject: 'Your AIRVERSE verification code',
    text:
      `Hi ${name},\n\n` +
      `Your AIRVERSE verification code is: ${otp}\n\n` +
      `It expires in ${expiresInMinutes} minutes. ` +
      `If you did not create an account, you can ignore this email.`,
    html:
      `<p>Hi ${safeName},</p>` +
      `<p>Your AIRVERSE verification code is:</p>` +
      `<p style="font-size:28px;font-weight:bold;letter-spacing:6px;">${otp}</p>` +
      `<p>It expires in ${expiresInMinutes} minutes. ` +
      `If you did not create an account, you can ignore this email.</p>`,
  });
};

module.exports = { sendOtpEmail };