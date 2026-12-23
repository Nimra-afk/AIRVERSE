'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '../../../components/Navbar';
import { eventsApi, registrationsApi, ApiError } from '../../../lib/api';
import { clearSession, getSession } from '../../../lib/auth';
import '../../../styles/student.css';
import '../../../styles/student-detail.css';

const PKT = 'Asia/Karachi';

const formatDay = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-PK', {
        timeZone: PKT,
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Date TBA';

const formatTime = (value) =>
  value
    ? new Date(value).toLocaleTimeString('en-PK', {
        timeZone: PKT,
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

const formatDeadline = (value) =>
  value
    ? new Date(value).toLocaleString('en-PK', {
        timeZone: PKT,
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
      })
    : null;

export default function EventDetailsPage() {
  const { id } = useParams();
  const router = useRouter();

  // undefined = not checked yet, null = logged out, object = logged in
  const [session, setSession] = useState(undefined);

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
  const [seatsLeft, setSeatsLeft] = useState(null);
  const [registering, setRegistering] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error' | 'info', text }

  // Read the login session on the browser only.
  useEffect(() => {
    setSession(getSession());
  }, []);

  // Load the event for everyone, logged in or not.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setLoadError('');

    (async () => {
      try {
        const data = await eventsApi.getById(id);
        if (cancelled) return;
        setEvent(data.event);
        setSeatsLeft(
          data.event.capacity != null && data.event.registeredCount != null
            ? data.event.capacity - data.event.registeredCount
            : null
        );
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
        } else {
          setLoadError(err instanceof ApiError ? err.message : 'Could not load this event.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Only students hold registrations, so only students check their own seat.
  useEffect(() => {
    if (!session || session.user?.role !== 'student') {
      setAlreadyRegistered(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const mine = await registrationsApi.listMine(session.token);
        const hasActive = (mine.registrations || []).some(
          (r) => r.event && r.event._id === id && r.status !== 'cancelled'
        );
        if (!cancelled) setAlreadyRegistered(hasActive);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          setSession(null);
        }
        // Other failures are ignored here. The Register button still works,
        // and the backend's "already registered" message covers it.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [session, id]);

  const handleRegister = async () => {
    if (!session || session.user?.role !== 'student') return;

    setRegistering(true);
    setFeedback(null);
    try {
      const data = await registrationsApi.register(id, session.token);
      setAlreadyRegistered(true);
      if (data.seatsLeft != null) setSeatsLeft(data.seatsLeft);
      setFeedback({ type: 'success', text: data.message || "You're registered for this event." });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        router.replace('/login');
        return;
      }
      if (err instanceof ApiError && err.status === 409 && /already registered/i.test(err.message)) {
        setAlreadyRegistered(true);
        setFeedback({ type: 'info', text: "You're already registered for this event." });
      } else {
        setFeedback({
          type: 'error',
          text: err instanceof ApiError ? err.message : 'Registration failed. Please try again.',
        });
      }
    } finally {
      setRegistering(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <main className="st-wrap st-page">
          <p className="st-status">Loading event...</p>
        </main>
      </>
    );
  }

  if (notFound || !event) {
    return (
      <>
        <Navbar />
        <main className="st-wrap st-page">
          <div className="st-empty">
            <span className="st-empty-orb" aria-hidden="true" />
            <h1 className="st-empty-title">This event is not available</h1>
            <p className="st-empty-text">
              It may have been removed, or it isn't approved yet.
            </p>
            <Link href="/events" className="btn btn-ghost">Back to events</Link>
          </div>
        </main>
      </>
    );
  }

  if (loadError) {
    return (
      <>
        <Navbar />
        <main className="st-wrap st-page">
          <Link href="/events" className="text-link st-back">← All events</Link>
          <p className="st-error" role="alert">{loadError}</p>
        </main>
      </>
    );
  }

  // Client-side checks mirror the backend rules, so people see why registration is off.
  // The backend still makes the final decision.
  const now = new Date();
  const ended = new Date(event.endDate || event.startDate) <= now;
  const started = new Date(event.startDate) <= now;
  const deadlinePassed = event.registrationDeadline && new Date(event.registrationDeadline) < now;
  const isFull = seatsLeft !== null && seatsLeft <= 0;
  const isTeam = event.registrationType === 'team';
  const isPaid = event.eventType === 'paid';

  let blockedReason = null;
  if (ended) blockedReason = 'This event has already ended.';
  else if (isTeam) blockedReason = 'Team registration is coming soon.';
  else if (started) blockedReason = 'This event has already started.';
  else if (deadlinePassed) blockedReason = 'The registration deadline has passed.';
  else if (isFull) blockedReason = 'This event is full.';

  const isStudent = session?.user?.role === 'student';
  const canRegister = isStudent && !blockedReason && !alreadyRegistered;

  const sameDay =
    event.endDate &&
    new Intl.DateTimeFormat('en-CA', { timeZone: PKT }).format(new Date(event.startDate)) ===
      new Intl.DateTimeFormat('en-CA', { timeZone: PKT }).format(new Date(event.endDate));
  const timeText =
    event.endDate && sameDay
      ? `${formatTime(event.startDate)} – ${formatTime(event.endDate)}`
      : formatTime(event.startDate);

  let buttonLabel = 'Register';
  if (registering) buttonLabel = 'Registering...';
  else if (alreadyRegistered) buttonLabel = "You're registered";
  else if (ended) buttonLabel = 'Event ended';
  else if (blockedReason) buttonLabel = 'Registration closed';

  const renderRegisterAction = () => {
    // Session not checked yet: keep the button disabled so nothing flashes
    if (session === undefined) {
      return (
        <button type="button" className="btn btn-primary sd-register" disabled>
          Checking...
        </button>
      );
    }

    // Logged out: registering needs a student login
    if (!session) {
      return (
        <>
          <Link href="/login" className="btn btn-primary sd-register">
            Log in to register
          </Link>
          <p className="sd-note">Students log in with their university email to register.</p>
        </>
      );
    }

    // Logged in as someone other than a student
    if (!isStudent) {
      return (
        <>
          <button type="button" className="btn btn-primary sd-register" disabled>
            Registration is for students
          </button>
          <p className="sd-note">Log in with a student account to register for events.</p>
        </>
      );
    }

    return (
      <>
        <button
          type="button"
          className="btn btn-primary sd-register"
          onClick={handleRegister}
          disabled={!canRegister || registering}
        >
          {buttonLabel}
        </button>
        {blockedReason && !alreadyRegistered && <p className="sd-note">{blockedReason}</p>}
        {alreadyRegistered && (
          <Link href="/my-registrations" className="text-link sd-mine">
            View my registrations
          </Link>
        )}
      </>
    );
  };

  return (
    <>
      <Navbar />
      <main className="st-wrap st-page">
        <Link href="/events" className="text-link st-back">← All events</Link>

        <div className="sd-layout">
          <section className="sd-main">
            <span className="st-chip">{event.category?.replace(/-/g, ' ')}</span>
            <h1 className="sd-title">{event.title}</h1>
            {event.organizer?.name && (
              <p className="sd-organizer">Organized by {event.organizer.name}</p>
            )}
            <p className="sd-description">{event.description}</p>
          </section>

          <aside className="sd-panel" aria-label="Event details and registration">
            <dl className="sd-facts">
              <div>
                <dt>Date</dt>
                <dd>{formatDay(event.startDate)}</dd>
              </div>
              <div>
                <dt>Time</dt>
                <dd>{timeText || 'TBA'}</dd>
              </div>
              <div>
                <dt>Venue</dt>
                <dd>{event.venue || 'Venue TBA'}</dd>
              </div>
              {event.registrationDeadline && (
                <div>
                  <dt>Register by</dt>
                  <dd>{formatDeadline(event.registrationDeadline)}</dd>
                </div>
              )}
              {event.capacity != null && (
                <div>
                  <dt>Capacity</dt>
                  <dd>
                    {seatsLeft !== null
                      ? `${Math.max(seatsLeft, 0)} of ${event.capacity} seats left`
                      : `${event.capacity} seats`}
                  </dd>
                </div>
              )}
              <div>
                <dt>Entry</dt>
                <dd className={isPaid ? 'sd-paid' : ''}>
                  {isPaid ? `Rs. ${event.price}` : 'Free'}
                </dd>
              </div>
            </dl>

            {ended && (
              <p className="sd-note">
                This event has finished. It is kept in the archive, and registrations are closed.
              </p>
            )}

            {isPaid && (
              <p className="sd-note">
                This is a paid event. Payment is not handled in the app yet, so confirm payment with the organizer.
              </p>
            )}

            {feedback && (
              <p className={`sd-feedback is-${feedback.type}`} role="status">
                {feedback.text}
              </p>
            )}

            {renderRegisterAction()}
          </aside>
        </div>
      </main>
    </>
  );
}