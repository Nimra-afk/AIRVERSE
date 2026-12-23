'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSession } from './auth';
import { homeForRole } from './roles';

// Protects a page for one role.
// - No session: send to /login.
// - Logged in with a different role: send to that role's own home page.
// The backend still enforces the real checks on every API call.
export function useRoleSession(role) {
  const router = useRouter();
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const current = getSession();

    if (!current) {
      router.replace('/login');
      return;
    }

    if (current.user?.role !== role) {
      router.replace(homeForRole(current.user?.role));
      return;
    }

    setSession(current);
    setReady(true);
  }, [router, role]);

  return { session, ready };
}