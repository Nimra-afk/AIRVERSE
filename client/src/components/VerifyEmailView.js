'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import AuthShell from './AuthShell';
import AuthField from './AuthField';
import OtpInput from './OtpInput';
import { authApi } from '../lib/api';
import { normalizeEmail, validateStudentEmail } from '../lib/validation';

// These follow the backend: a code lasts 10 minutes, allows 5 wrong tries,
// and a new code can be requested once every 60 seconds.
const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;
const emptyDigits = () => Array(CODE_LENGTH).fill('');

export default function VerifyEmailView() {
  const router = useRouter();
  const params = useSearchParams();
  const emailFromUrl = params.get('email') || '';
  const from = params.get('from');
  const emailNotSent = params.get('sent') === '0';

  const [email, setEmail] = useState(emailFromUrl);
  const [emailError, setEmailError] = useState('');
  const [digits, setDigits] = useState(emptyDigits);
  const [boxesKey, setBoxesKey] = useState(0); // changing it resets the boxes and refocuses the first one
  const [status, setStatus] = useState('idle'); // idle | verifying | success
  const [error, setError] = useState('');
  const [alreadyVerified, setAlreadyVerified] = useState(false);
  const [needsNewCode, setNeedsNewCode] = useState(false);
  const [info, setInfo] = useState('');
  const [resending, setResending] = useState(false);
  // Right after signup the backend has just sent a code, so the 60 seconds are already running
  const [cooldown, setCooldown] = useState(() => (from === 'signup' && !emailNotSent ? RESEND_SECONDS : 0));

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (status !== 'success') return undefined;
    const timer = setTimeout(() => {
      router.push(`/login?verified=1&email=${encodeURIComponent(normalizeEmail(email))}`);
    }, 2800);
    return () => clearTimeout(timer);
  }, [status, router, email]);

  const resetBoxes = () => {
    setDigits(emptyDigits());
    setBoxesKey((key) => key + 1);
  };

  const handleDigitsChange = (next) => {
    setDigits(next);
    if (error) setError('');
  };

  const handleVerify = async (event) => {
    event.preventDefault();
    if (status === 'verifying') return;

    setError('');
    setInfo('');
    setAlreadyVerified(false);

    const emailMessage = validateStudentEmail(email);
    setEmailError(emailMessage);
    if (emailMessage) return;

    const code = digits.join('');
    if (code.length < CODE_LENGTH) {
      setError(`Enter all ${CODE_LENGTH} digits of your code.`);
      return;
    }

    setStatus('verifying');
    try {
      await authApi.verifyEmail({ email: normalizeEmail(email), otp: code });
      setStatus('success');
    } catch (err) {
      setStatus('idle');
      setError(err.message);
      resetBoxes();

      if (err.status === 429 || /expired|no active|request a new/i.test(err.message)) {
        setNeedsNewCode(true);
      }
      if (/already verified/i.test(err.message)) {
        setAlreadyVerified(true);
      }
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;

    const emailMessage = validateStudentEmail(email);
    setEmailError(emailMessage);
    if (emailMessage) return;

    setResending(true);
    setError('');
    setInfo('');

    try {
      const data = await authApi.resendOtp({ email: normalizeEmail(email) });
      setInfo(
        (data && data.message) ||
          'A new code is on its way. Check your inbox and your spam folder.'
      );
      setCooldown(RESEND_SECONDS);
      setNeedsNewCode(false);
      resetBoxes();
    } catch (err) {
      setError(err.message);
      const wait = err.data && err.data.retryAfter;
      if (err.status === 429 && wait) setCooldown(Number(wait));
    } finally {
      setResending(false);
    }
  };

  const loginHref = `/login?email=${encodeURIComponent(normalizeEmail(email))}`;

  if (status === 'success') {
    return (
      <AuthShell
        title="Email verified"
        intro="Your account is ready. Taking you to log in…"
        artTitle="You are in."
        artText="Your student account is verified and ready for events."
      >
        <div className="verify-done" role="status">
          <svg className="verify-check" width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
            <circle cx="42" cy="42" r="40" fill="#dccaff" />
            <path d="M26 43l11 11 21-24" fill="none" stroke="#14204a" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <Link
            className="btn btn-primary auth-submit"
            href={`/login?verified=1&email=${encodeURIComponent(normalizeEmail(email))}`}
          >
            Continue to log in
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Check your email"
      intro={
        emailFromUrl ? (
          <>
            We sent a 6-digit code to <strong>{emailFromUrl}</strong>. It expires in 10 minutes.
          </>
        ) : (
          'Enter your university email and the 6-digit code we sent you. It expires in 10 minutes.'
        )
      }
      artTitle="One quick step."
      artText="Confirm your student email and your event pass is ready."
    >
      <form className="auth-form" onSubmit={handleVerify} noValidate>
        {emailNotSent && (
          <div className="auth-alert" role="alert">
            Your account was created, but we could not send the email. Use “Send a new code” below.
          </div>
        )}

        {from === 'login' && (
          <div className="auth-note">
            Your email is not verified yet. If you do not have a recent code, send a new one below.
          </div>
        )}

        {!emailFromUrl && (
          <AuthField
            label="University email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setEmailError('');
            }}
            error={emailError}
            autoComplete="email"
            placeholder="yourid@students.au.edu.pk"
          />
        )}

        <div>
          <OtpInput
            key={boxesKey}
            digits={digits}
            onChange={handleDigitsChange}
            disabled={status === 'verifying'}
            invalid={Boolean(error)}
          />
          <p className="otp-help">You have 5 attempts per code. Not in your inbox? Check spam.</p>
        </div>

        {error && (
          <div className="auth-alert" role="alert">
            {error}{' '}
            {alreadyVerified && <Link href={loginHref}>Log in</Link>}
          </div>
        )}

        {info && (
          <div className="auth-success" role="status">
            {info}
          </div>
        )}

        <button className="btn btn-primary auth-submit" type="submit" disabled={status === 'verifying'} aria-busy={status === 'verifying'}>
          {status === 'verifying' && <span className="spinner" aria-hidden="true" />}
          {status === 'verifying' ? 'Verifying…' : 'Verify email'}
        </button>
      </form>

      <p className="resend">
        Did not get a code?{' '}
        <button
          type="button"
          className="link-button"
          data-attention={needsNewCode && cooldown === 0 ? 'true' : undefined}
          onClick={handleResend}
          disabled={cooldown > 0 || resending}
        >
          {resending ? 'Sending…' : cooldown > 0 ? `Send a new code in ${cooldown}s` : 'Send a new code'}
        </button>
      </p>

      <p className="auth-switch">
        Wrong address? <Link href="/signup">Start again</Link>
      </p>
    </AuthShell>
  );
}