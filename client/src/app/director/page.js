'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '../../components/Navbar';
import { directorApi, eventsApi, ApiError } from '../../lib/api';
import { clearSession } from '../../lib/auth';
import { formatDay, formatTime } from '../../lib/format';
import { useRoleSession } from '../../lib/useRoleSession';
import '../../styles/student.css';
import '../../styles/director.css';

export default function DirectorDashboardPage() {
  const router = useRouter();
  const { session, ready } = useRoleSession('admin');

  const [pending, setPending] = useState(null); // null while loading
  const [approvedCount, setApprovedCount] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    (async () => {
      try {
        const [pendingData, approvedData] = await Promise.all([
          directorApi.listPending(session.token),
          eventsApi.list({ limit: 1 }), // the public list returns the approved total
        ]);
        if (cancelled) return;
        setPending(pendingData.events || []);
        // The API nests paging information under "pagination"
        setApprovedCount(approvedData.pagination?.total ?? null);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          router.replace('/login');
          return;
        }
        setError(err instanceof ApiError ? err.message : 'Could not load the dashboard.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, session, router]);

  if (!ready) return null;

  const firstName = session.user?.name?.split(' ')[0] || 'there';
  const oldest = pending ? pending.slice(0, 3) : [];

  return (
    <>
      <Navbar />
      <main className="st-wrap st-page">
        <section className="st-welcome">
          <p className="st-eyebrow">Director dashboard</p>
          <h1 className="st-page-title">Welcome, {firstName}.</h1>
          <p className="st-page-sub">Review what organizers have submitted and decide what goes live.</p>
          <div className="st-quick">
            <Link href="/director/pending" className="btn btn-primary">
              Review requests
              {pending && pending.length > 0 ? ` (${pending.length})` : ''}
            </Link>
          </div>
        </section>

        {error && <p className="st-error" role="alert">{error}</p>}

        <section className="dr-counts" aria-label="Event counts">
          <div className="dr-count is-pending">
            <span className="dr-count-number">{pending === null ? '—' : pending.length}</span>
            <span className="dr-count-label">Awaiting approval</span>
          </div>
          <div className="dr-count is-approved">
            <span className="dr-count-number">{approvedCount ?? '—'}</span>
            <span className="dr-count-label">Approved and live</span>
          </div>
          <div className="dr-count is-rejected">
            <span className="dr-count-number">—</span>
            <span className="dr-count-label">Rejected</span>
            <span className="dr-count-note">Not tracked yet: no endpoint lists rejected events.</span>
          </div>
        </section>

        <section className="dr-block" aria-labelledby="oldest-title">
          <div className="dr-block-head">
            <h2 id="oldest-title" className="section-title">Waiting longest</h2>
            <Link href="/director/pending" className="text-link">See all requests</Link>
          </div>

          {pending === null ? (
            <p className="st-status">Loading requests...</p>
          ) : oldest.length === 0 ? (
            <div className="st-empty">
              <span className="st-empty-orb" aria-hidden="true" />
              <h3 className="st-empty-title">All caught up</h3>
              <p className="st-empty-text">No events are waiting for approval right now.</p>
            </div>
          ) : (
            <ul className="dr-list">
              {oldest.map((event) => (
                <li key={event._id} className="dr-card">
                  <div className="dr-card-main">
                    <h3 className="dr-card-title">{event.title}</h3>
                    <p className="dr-meta">
                      {[event.organizer?.name, formatDay(event.startDate), formatTime(event.startDate)]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <div className="dr-card-action">
                    <Link href={`/director/pending/${event._id}`} className="btn btn-ghost">
                      Review
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}