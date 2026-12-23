// Where each role lands after login, or when it opens a page it isn't allowed on.
export function homeForRole(role) {
  if (role === 'student') return '/dashboard';
  if (role === 'organizer') return '/organizer';
  if (role === 'admin') return '/director';
  return '/';
}