'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '../../../components/Navbar';
import { directorApi, ApiError } from '../../../lib/api';
import { clearSession } from '../../../lib/auth';
import { formatDay, formatDateTime, formatTime } from '../../../lib/format';
import { useRoleSession } from '../../../lib/useRoleSession';
import '../../../styles/student.css';
import '../../../styles/director.css';

export default function PendingRequestsPage() {
  const router = useRouter();
  const { session, ready } = useRoleSession('admin');

  const [events, setEvents] = useState(null); // null while loading
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    (async () => {
      try {
        const data = await directorApi.listPending(session.token);
        if (!cancelled) setEvents(data.events || []);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          router.replace('/login');
          return;
        }
        setError(err instanceof ApiError ? err.message : 'Could not load requests.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, session, router]);

  if (!ready) return null;

  return (
    <>
      <Navbar />
      <main className="st-wrap st-page">
        <header className="st-page-head">
          <Link href="/director" className="text-link dr-back">← Director dashboard</Link>
          <p className="st-eyebrow">Approvals</p>
          <h1 className="st-page-title">Pending requests</h1>
          <p className="st-page-sub">Oldest submissions first. Open a request to review it in full.</p>
        </header>

        {error && <p className="st-error" role="alert">{error}</p>}

        {events === null ? (
          <p className="st-status">Loading requests...</p>
        ) : events.length === 0 ? (
          <div className="st-empty">
            <span className="st-empty-orb" aria-hidden="true" />
            <h2 className="st-empty-title">Nothing to review</h2>
            <p className="st-empty-text">
              New submissions from organizers will appear here as soon as they are sent.
            </p>
          </div>
        ) : (
          <ul className="dr-list">
            {events.map((event) => {
              const isPaid = event.eventType === 'paid';
              return (
                <li key={event._id} className="dr-card">
                  <div className="dr-card-main">
                    <div className="dr-chips">
                      <span className="dr-chip">{event.category?.replace(/-/g, ' ')}</span>
                      <span className={`dr-chip${isPaid ? ' is-paid' : ''}`}>
                        {isPaid ? `Rs. ${event.price}` : 'Free'}
                      </span>
                    </div>
                    <h2 className="dr-card-title">{event.title}</h2>
                    <p className="dr-meta">
                      {[
                        event.organizer?.name && `By ${event.organizer.name}`,
                        formatDay(event.startDate),
                        formatTime(event.startDate),
                        event.venue,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {event.submittedAt && (
                      <p className="dr-meta">Submitted {formatDateTime(event.submittedAt)}</p>
                    )}
                  </div>
                  <div className="dr-card-action">
                    <Link href={`/director/pending/${event._id}`} className="btn btn-primary">
                      Review
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}