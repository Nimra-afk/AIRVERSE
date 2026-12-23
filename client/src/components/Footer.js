'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Logo from './Logo';

export default function Footer() {
  // The year is read in the browser after mount. Reading the date while the page is
  // prerendered makes the build fail, because the value changes between renders.
  const [year, setYear] = useState(null);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <div className="footer-brand">
              <Logo size={44} />
              <span className="brand-text">
                <span className="brand-word">AIRVERSE</span>
                <span className="brand-sub">Air University, Pakistan</span>
              </span>
            </div>
            <p className="footer-about">
              Your Campus. Your Universe. One place for every event on campus.
            </p>
          </div>
          <div>
            <h3>Explore</h3>
            <ul>
              <li><Link href="/events">Events</Link></li>
              <li><Link href="/societies">Societies</Link></li>
              <li><a href="#categories">Categories</a></li>
              <li><a href="#upcoming">Upcoming</a></li>
            </ul>
          </div>
          <div>
            <h3>Account</h3>
            <ul>
              <li><Link href="/login">Log in</Link></li>
              <li><Link href="/signup">Sign up</Link></li>
            </ul>
          </div>
          <div>
            <h3>For organizers</h3>
            <ul>
              <li><Link href="/organizer/events/new">Propose an event</Link></li>
              <li><Link href="/director/pending">Director approval</Link></li>
            </ul>
          </div>
        </div>
        <p className="footer-legal">
          © {year ?? ''} AIRVERSE. Student sign-up is limited to Air University
          student email addresses.
        </p>
        <p className="footer-mark" aria-hidden="true">AIRVERSE</p>
      </div>
    </footer>
  );
}