'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '../../../components/Navbar';
import { STATUS_LABELS } from '../../../components/EventForm';
import { organizerApi, ApiError } from '../../../lib/api';
import { clearSession } from '../../../lib/auth';
import { useRoleSession } from '../../../lib/useRoleSession';
import '../../../styles/student.css';
import '../../../styles/organizer.css';
import '../../../styles/organizer-manage.css';

// Only these statuses can be edited or submitted
const EDITABLE = ['draft', 'rejected'];

const formatDay = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-PK', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Date TBA';

export default function ManageEventsPage() {
  const router = useRouter();
  const { session, ready } = useRoleSession('organizer');

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text }
  const [busyId, setBusyId] = useState(null);

  const redirectIfExpired = useCallback(
    (err) => {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        router.replace('/login');
        return true;
      }
      return false;
    },
    [router]
  );

  const loadEvents = useCallback(
    async (token) => {
      setLoading(true);
      setError('');
      try {
        const data = await organizerApi.listMine(token);
        setEvents(data.events || []);
      } catch (err) {
        if (redirectIfExpired(err)) return;
        setError(err instanceof ApiError ? err.message : 'Could not load your events.');
      } finally {
        setLoading(false);
      }
    },
    [redirectIfExpired]
  );

  useEffect(() => {
    if (!ready) return;
    loadEvents(session.token);
  }, [ready, session, loadEvents]);

  const handleSubmit = async (event) => {
    setBusyId(event._id);
    setFeedback(null);
    try {
      await organizerApi.submitEvent(event._id, session.token);
      setFeedback({ type: 'success', text: `"${event.title}" was sent to the director for approval.` });
      await loadEvents(session.token);
    } catch (err) {
      if (redirectIfExpired(err)) return;
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Could not submit this event.',
      });
    } finally {
      setBusyId(null);
    }
  };

  if (!ready) return null;

  return (
    <>
      <Navbar />
      <main className="st-wrap st-page">
        <header className="st-page-head">
          <Link href="/organizer" className="text-link st-back">← Organizer dashboard</Link>
          <p className="st-eyebrow">Manage</p>
          <h1 className="st-page-title">My events</h1>
          <p className="st-page-sub">Edit drafts, resubmit rejected events, and track approvals.</p>
        </header>

        <div className="org-actions-row">
          <Link href="/organizer/events/new" className="btn btn-primary">Create an event</Link>
        </div>

        {feedback && (
          <p className={`om-banner is-${feedback.type}`} role={feedback.type === 'error' ? 'alert' : 'status'}>
            {feedback.text}
          </p>
        )}

        {error && <p className="st-error" role="alert">{error}</p>}

        {loading ? (
          <p className="st-status">Loading your events...</p>
        ) : events.length === 0 ? (
          <div className="st-empty">
            <span className="st-empty-orb" aria-hidden="true" />
            <h2 className="st-empty-title">No events yet</h2>
            <p className="st-empty-text">Create your first event and it will appear here.</p>
            <Link href="/organizer/events/new" className="btn btn-primary">Create an event</Link>
          </div>
        ) : (
          <ul className="om-list">
            {events.map((event) => {
              const editable = EDITABLE.includes(event.status);
              const isBusy = busyId === event._id;
              return (
                <li key={event._id} className={`om-row is-${event.status}`}>
                  <div className="om-main">
                    <span className={`om-status is-${event.status}`}>
                      {STATUS_LABELS[event.status] || event.status}
                    </span>
                    <h2 className="om-title">{event.title}</h2>
                    <p className="om-meta">
                      {[event.category?.replace(/-/g, ' '), formatDay(event.startDate), event.venue]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {event.status === 'rejected' && event.rejectionReason && (
                      <p className="om-reason">
                        <strong>Why it was rejected:</strong> {event.rejectionReason}
                      </p>
                    )}
                  </div>

                  <div className="om-actions">
                    {editable && (
                      <>
                        <Link href={`/organizer/events/${event._id}`} className="btn btn-ghost">
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => handleSubmit(event)}
                          disabled={isBusy}
                        >
                          {isBusy
                            ? 'Submitting...'
                            : event.status === 'rejected'
                            ? 'Resubmit'
                            : 'Submit'}
                        </button>
                      </>
                    )}
                    {!editable && (
                      <span className="om-note">
                        {event.status === 'pending_approval'
                          ? 'Waiting for the director'
                          : event.status === 'approved'
                          ? 'Live for students'
                          : ''}
                      </span>
                    )}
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