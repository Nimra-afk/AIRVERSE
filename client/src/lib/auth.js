// Keeps the logged-in student's token and details in the browser.
// The token is the JWT the backend returns from /api/auth/login (valid for 1 day).
const TOKEN_KEY = 'airverse_token';
const USER_KEY = 'airverse_user';

// Reads the "exp" time stored inside a JWT (a JWT's payload is readable, not secret)
function readExpiry(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(payload));
    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null;
  }
}

export function saveSession({ token, user }) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // storage can be blocked (for example in private mode); the student simply has to log in again later
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // nothing to clear
  }
}

// Returns { token, user } or null. An expired token counts as logged out.
export function getSession() {
  if (typeof window === 'undefined') return null;
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    if (!token || !rawUser) return null;

    const expiresAt = readExpiry(token);
    if (expiresAt && expiresAt <= Date.now()) {
      clearSession();
      return null;
    }

    return { token, user: JSON.parse(rawUser) };
  } catch {
    return null;
  }
}