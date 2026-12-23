'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '../../components/Navbar';
import { registrationsApi, ApiError } from '../../lib/api';
import { clearSession } from '../../lib/auth';
import { useStudentSession } from '../../lib/useStudentSession';
import '../../styles/student.css';
import '../../styles/student-registrations.css';

const formatDay = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-PK', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Date TBA';

const formatTime = (value) =>
  value
    ? new Date(value).toLocaleTimeString('en-PK', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

const STATUS_LABELS = {
  registered: 'Confirmed',
  cancelled: 'Cancelled',
};

export default function MyRegistrationsPage() {
  const router = useRouter();
  const { session, ready } = useStudentSession();

  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text }

  const [confirmTarget, setConfirmTarget] = useState(null); // registration waiting for confirmation
  const [cancelling, setCancelling] = useState(false);

  // Load the student's own registrations (the backend filters by the logged-in student).
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    (async () => {
      try {
        const data = await registrationsApi.listMine(session.token);
        if (!cancelled) setRegistrations(data.registrations || []);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          router.replace('/login');
          return;
        }
        setError(err instanceof ApiError ? err.message : 'Could not load your registrations.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, session, router]);

  // Close the confirmation dialog with Escape.
  useEffect(() => {
    if (!confirmTarget) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !cancelling) setConfirmTarget(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmTarget, cancelling]);

  const handleCancel = async () => {
    if (!confirmTarget) return;
    setCancelling(true);
    setFeedback(null);
    const target = confirmTarget;

    try {
      await registrationsApi.cancel(target._id, session.token);
      setRegistrations((prev) =>
        prev.map((r) => (r._id === target._id ? { ...r, status: 'cancelled' } : r))
      );
      setFeedback({
        type: 'success',
        text: `Your place at ${target.event?.title || 'this event'} has been cancelled.`,
      });
      setConfirmTarget(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        router.replace('/login');
        return;
      }
      if (err instanceof ApiError && err.status === 409) {
        // Already cancelled on another tab or device: show it as cancelled.
        setRegistrations((prev) =>
          prev.map((r) => (r._id === target._id ? { ...r, status: 'cancelled' } : r))
        );
      }
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Cancellation failed. Please try again.',
      });
      setConfirmTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  if (!ready) return null;

  // Upcoming events first, soonest at the top. Cancelled registrations go to the bottom.
  const sorted = [...registrations].sort((a, b) => {
    const aCancelled = a.status === 'cancelled' ? 1 : 0;
    const bCancelled = b.status === 'cancelled' ? 1 : 0;
    if (aCancelled !== bCancelled) return aCancelled - bCancelled;
    return new Date(a.event?.startDate || 0) - new Date(b.event?.startDate || 0);
  });

  const now = new Date();
  const canCancel = (r) =>
    r.status === 'registered' && r.event && new Date(r.event.startDate) > now;

  return (
    <>
      <Navbar />
      <main className="st-wrap st-page">
        <header className="st-page-head">
          <p className="st-eyebrow">Your tickets</p>
          <h1 className="st-page-title">My registrations</h1>
          <p className="st-page-sub">Every event you've signed up for, in one place.</p>
        </header>

        {feedback && (
          <p
            className={`mr-feedback is-${feedback.type}`}
            role={feedback.type === 'error' ? 'alert' : 'status'}
          >
            {feedback.text}
          </p>
        )}

        {error && <p className="st-error" role="alert">{error}</p>}

        {loading ? (
          <p className="st-status">Loading your registrations...</p>
        ) : sorted.length === 0 ? (
          <div className="st-empty">
            <span className="st-empty-orb" aria-hidden="true" />
            <h2 className="st-empty-title">No tickets yet</h2>
            <p className="st-empty-text">
              Find something you like and register. Your registrations will show up here.
            </p>
            <Link href="/events" className="btn btn-primary">Browse events</Link>
          </div>
        ) : (
          <ul className="mr-list">
            {sorted.map((r) => {
              const event = r.event;
              const isCancelled = r.status === 'cancelled';
              return (
                <li key={r._id} className={`mr-item${isCancelled ? ' is-cancelled' : ''}`}>
                  <div className="mr-main">
                    <span className={`mr-status is-${r.status}`}>
                      {STATUS_LABELS[r.status] || r.status}
                    </span>
                    <h2 className="mr-title">
                      {event ? (
                        <Link href={`/events/${event._id || event.id}`}>{event.title}</Link>
                      ) : (
                        'Event unavailable'
                      )}
                    </h2>
                    {event && (
                      <p className="mr-meta">
                        {[formatDay(event.startDate), formatTime(event.startDate), event.venue]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                    {r.registeredAt && (
                      <p className="mr-meta mr-small">
                        Registered {formatDay(r.registeredAt)}
                      </p>
                    )}
                  </div>

                  <div className="mr-actions">
                    {canCancel(r) ? (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => setConfirmTarget(r)}
                      >
                        Cancel registration
                      </button>
                    ) : (
                      <span className="mr-note">
                        {isCancelled
                          ? 'This place was released.'
                          : 'Cancellation is closed for this event.'}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      {confirmTarget && (
        <div className="mr-overlay" role="presentation" onClick={() => !cancelling && setConfirmTarget(null)}>
          <div
            className="mr-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mr-dialog-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="mr-dialog-title" className="mr-dialog-title">Cancel this registration?</h2>
            <p className="mr-dialog-text">
              You'll give up your place at{' '}
              <strong>{confirmTarget.event?.title || 'this event'}</strong>. This can't be undone,
              and the seat may go to someone else.
            </p>
            <div className="mr-dialog-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setConfirmTarget(null)}
                disabled={cancelling}
              >
                Keep my place
              </button>
              <button
                type="button"
                className="btn btn-primary mr-danger"
                onClick={handleCancel}
                disabled={cancelling}
              >
                {cancelling ? 'Cancelling...' : 'Yes, cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}