'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Logo from './Logo';
import { getSession, clearSession } from '../lib/auth';

const publicLinks = [
  { href: '/events', label: 'Explore events' },
  { href: '/societies', label: 'Societies' },
];

const studentLinks = [
  { href: '/events', label: 'Explore events' },
  { href: '/my-registrations', label: 'My registrations' },
  { href: '/societies', label: 'Societies' },
];

const organizerLinks = [
  { href: '/events', label: 'Explore events' },
  { href: '/organizer', label: 'Organizer' },
  { href: '/organizer/events/new', label: 'Create event' },
  { href: '/societies', label: 'Societies' },
];

const directorLinks = [
  { href: '/events', label: 'Explore events' },
  { href: '/director', label: 'Director' },
  { href: '/director/pending', label: 'Pending requests' },
  { href: '/societies', label: 'Societies' },
];

export default function Navbar() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Start logged out so the server and first browser render match, then read the session.
  const [session, setSession] = useState(null);

  useEffect(() => {
    setSession(getSession());
  }, []);

  const close = () => setOpen(false);

  const role = session?.user?.role;
  const isStudent = role === 'student';
  const isOrganizer = role === 'organizer';
  const isDirector = role === 'admin';

  let links = publicLinks;
  if (isStudent) links = studentLinks;
  if (isOrganizer) links = organizerLinks;
  if (isDirector) links = directorLinks;

  const handleLogout = () => {
    clearSession();
    setSession(null);
    close();
    router.push('/');
  };

  return (
    <header className="nav">
      <nav className="wrap nav-inner" aria-label="Main">
        <Link href="/" className="brand" onClick={close}>
          <Logo size={44} />
          <span className="brand-text">
            <span className="brand-word">AIRVERSE</span>
            <span className="brand-sub">Air University</span>
          </span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="nav-menu"
          onClick={() => setOpen(!open)}
        >
          <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
          <span className="nav-toggle-bars" aria-hidden="true" />
        </button>

        <div id="nav-menu" className="nav-menu" data-open={open}>
          <ul className="nav-links">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={close}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="nav-actions">
            {session ? (
              <>
                {isStudent && (
                  <Link href="/dashboard" className="btn btn-ghost" onClick={close}>
                    Dashboard
                  </Link>
                )}
                <button type="button" className="btn btn-primary" onClick={handleLogout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="btn btn-ghost" onClick={close}>
                  Log in
                </Link>
                <Link href="/signup" className="btn btn-primary" onClick={close}>
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}