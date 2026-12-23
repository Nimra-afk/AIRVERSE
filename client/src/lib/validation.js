// Rules the backend enforces, checked here first so students get instant feedback.
export const STUDENT_EMAIL_DOMAIN = '@students.au.edu.pk';
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export const normalizeEmail = (value) => value.trim().toLowerCase();

// Any valid email address (login uses this, because organizers and admins
// will also log in here later)
export function validateEmailFormat(value) {
  const email = normalizeEmail(value);
  if (!email) return 'Enter your email';
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid email address';
  return '';
}

// Signup and verification are only for Air University students
export function validateStudentEmail(value) {
  const email = normalizeEmail(value);
  if (!email) return 'Enter your university email';
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid email address';
  if (!email.endsWith(STUDENT_EMAIL_DOMAIN)) {
    return `Use your Air University student email, ending in ${STUDENT_EMAIL_DOMAIN}`;
  }
  return '';
}