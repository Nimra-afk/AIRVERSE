'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import AuthShell from './AuthShell';
import AuthField from './AuthField';
import { authApi } from '../lib/api';
import { saveSession } from '../lib/auth';
import { homeForRole } from '../lib/roles';
import { normalizeEmail, validateEmailFormat } from '../lib/validation';

export default function LoginView() {
  const router = useRouter();
  const params = useSearchParams();
  const justVerified = params.get('verified') === '1';

  const formRef = useRef(null);
  const [values, setValues] = useState({ email: params.get('email') || '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [unverified, setUnverified] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
    setFormError('');
    setUnverified(false);
  };

  const handleEmailBlur = () => {
    if (!values.email) return;
    setErrors((current) => ({ ...current, email: validateEmailFormat(values.email) }));
  };

  const focusFirstError = () => {
    setTimeout(() => {
      const field = formRef.current && formRef.current.querySelector('[aria-invalid="true"]');
      if (field) field.focus();
    }, 0);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;

    const found = {};
    const emailMessage = validateEmailFormat(values.email);
    if (emailMessage) found.email = emailMessage;
    if (!values.password) found.password = 'Enter your password';

    setErrors(found);
    setFormError('');
    setUnverified(false);

    if (Object.keys(found).length > 0) {
      focusFirstError();
      return;
    }

    setLoading(true);
    try {
      const data = await authApi.login({
        email: normalizeEmail(values.email),
        password: values.password,
      });

      // Keep the JWT so later requests can send it as "Authorization: Bearer <token>"
      saveSession({ token: data.token, user: data.user });

      // Send each role to its own home page: students to /dashboard,
      // organizers to /organizer, directors to /director
      router.push(homeForRole(data.user?.role));
    } catch (error) {
      setLoading(false);
      // The backend answers 403 for an account that has not entered its OTP yet
      if (error.status === 403 && /verif/i.test(error.message)) {
        setUnverified(true);
      } else {
        setFormError(error.message);
      }
    }
  };

  const verifyHref = `/verify-email?email=${encodeURIComponent(normalizeEmail(values.email))}&from=login`;

  return (
    <AuthShell
      title="Welcome back"
      intro="Log in to register for events and see your passes."
      artTitle="Your next event is waiting."
      artText="Log in to pick up where you left off."
    >
      <form ref={formRef} className="auth-form" onSubmit={handleSubmit} noValidate>
        {justVerified && (
          <div className="auth-success" role="status">
            Email verified. You can log in now.
          </div>
        )}

        {formError && (
          <div className="auth-alert" role="alert">
            {formError}
          </div>
        )}

        {unverified && (
          <div className="auth-note" role="alert">
            <strong>Verify your email first.</strong> Enter the 6-digit code we sent you to
            finish setting up your account.
            <Link className="btn btn-primary auth-note-action" href={verifyHref}>
              Verify my email
            </Link>
          </div>
        )}

        <AuthField
          label="University email"
          name="email"
          type="email"
          value={values.email}
          onChange={handleChange}
          onBlur={handleEmailBlur}
          error={errors.email}
          placeholder="yourid@students.au.edu.pk"
          autoComplete="email"
          disabled={loading}
        />

        <AuthField
          label="Password"
          name="password"
          type="password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
          autoComplete="current-password"
          disabled={loading}
        />

        <button className="btn btn-primary auth-submit" type="submit" disabled={loading} aria-busy={loading}>
          {loading && <span className="spinner" aria-hidden="true" />}
          {loading ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p className="auth-switch">
        New to AIRVERSE? <Link href="/signup">Create an account</Link>
      </p>
    </AuthShell>
  );
}