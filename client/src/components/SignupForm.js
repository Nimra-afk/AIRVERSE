'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthField from './AuthField';
import { authApi } from '../lib/api';
import { STUDENT_EMAIL_DOMAIN, normalizeEmail, validateStudentEmail } from '../lib/validation';

const EMPTY = { name: '', studentId: '', email: '', password: '', confirmPassword: '' };
const FIELDS = ['name', 'studentId', 'email', 'password', 'confirmPassword'];

// Returns an error message for one field, or '' when it is fine
function validateField(field, values) {
  switch (field) {
    case 'name': {
      const name = values.name.trim();
      if (!name) return 'Enter your full name';
      if (name.length < 2) return 'Your name looks too short';
      if (name.length > 80) return 'Keep your name under 80 characters';
      return '';
    }
    case 'studentId': {
      const id = values.studentId.trim();
      if (!id) return 'Enter your student ID';
      if (id.length > 20) return 'That student ID looks too long';
      return '';
    }
    case 'email':
      return validateStudentEmail(values.email);
    case 'password':
      if (!values.password) return 'Create a password';
      if (values.password.length < 6) return 'Use at least 6 characters';
      if (values.password.length > 72) return 'Use 72 characters or fewer';
      return '';
    case 'confirmPassword':
      if (!values.confirmPassword) return 'Confirm your password';
      if (values.confirmPassword !== values.password) return 'Passwords do not match';
      return '';
    default:
      return '';
  }
}

export default function SignupForm() {
  const router = useRouter();
  const formRef = useRef(null);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [emailTaken, setEmailTaken] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      const next = { ...current, [name]: '' };
      if (name === 'password') next.confirmPassword = '';
      return next;
    });
    setFormError('');
    if (name === 'email') setEmailTaken(false);
  };

  // Check a field when the student leaves it, but only if they typed something
  const handleBlur = (event) => {
    const { name } = event.target;
    if (!values[name]) return;
    setErrors((current) => ({ ...current, [name]: validateField(name, values) }));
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
    FIELDS.forEach((field) => {
      const message = validateField(field, values);
      if (message) found[field] = message;
    });
    setErrors(found);
    setFormError('');

    if (Object.keys(found).length > 0) {
      focusFirstError();
      return;
    }

    setLoading(true);
    const email = normalizeEmail(values.email);

    try {
      // Only these four fields are sent. The backend always creates a student.
      const data = await authApi.register({
        name: values.name.trim(),
        email,
        password: values.password,
        studentId: values.studentId.trim(),
      });

      const sent = data && data.emailSent === false ? '&sent=0' : '';
      router.push(`/verify-email?email=${encodeURIComponent(email)}&from=signup${sent}`);
    } catch (error) {
      setLoading(false);

      if (error.status === 409) {
        if (/student id/i.test(error.message)) {
          setErrors({ studentId: error.message });
        } else {
          setErrors({ email: error.message });
          setEmailTaken(true);
        }
      } else {
        setFormError(error.message);
      }
      focusFirstError();
    }
  };

  const verifyLink = `/verify-email?email=${encodeURIComponent(normalizeEmail(values.email))}`;

  return (
    <>
      <form ref={formRef} className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="auth-alert" role="alert">
            {formError}
          </div>
        )}

        <AuthField
          label="Full name"
          name="name"
          value={values.name}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.name}
          autoComplete="name"
          disabled={loading}
        />

        <AuthField
          label="Student ID"
          name="studentId"
          value={values.studentId}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.studentId}
          autoComplete="off"
          disabled={loading}
        />

        <AuthField
          label="University email"
          name="email"
          type="email"
          value={values.email}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.email}
          hint={`Must end in ${STUDENT_EMAIL_DOMAIN}`}
          placeholder={`yourid${STUDENT_EMAIL_DOMAIN}`}
          autoComplete="email"
          disabled={loading}
        />

        <AuthField
          label="Password"
          name="password"
          type="password"
          value={values.password}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.password}
          hint="At least 6 characters"
          autoComplete="new-password"
          disabled={loading}
        />

        <AuthField
          label="Confirm password"
          name="confirmPassword"
          type="password"
          value={values.confirmPassword}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.confirmPassword}
          autoComplete="new-password"
          disabled={loading}
        />

        {emailTaken && (
          <div className="auth-note">
            Already registered? <Link href="/login">Log in</Link>. If you never entered your code,{' '}
            <Link href={verifyLink}>verify your email</Link>.
          </div>
        )}

        <button className="btn btn-primary auth-submit" type="submit" disabled={loading} aria-busy={loading}>
          {loading && <span className="spinner" aria-hidden="true" />}
          {loading ? 'Creating your account…' : 'Create account'}
        </button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </>
  );
}