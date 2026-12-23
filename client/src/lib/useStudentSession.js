'use client';

import { useRoleSession } from './useRoleSession';

// Protects student-only pages. Organizers and directors who open a student page
// are sent to their own home page, not to the login form.
export function useStudentSession() {
  return useRoleSession('student');
}