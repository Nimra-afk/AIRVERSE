'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiRequest, ApiError } from '../lib/api';
import '../styles/upcoming.css';

const LIMIT = 5;
const PKT = 'Asia/Karachi';

// Display labels for the backend category values
const CATEGORY_LABELS = {
  technology: 'Technology',
  sports: 'Sports',
  'e-gaming': 'E-Gaming',
  cultural: 'Cultural',
  music: 'Music',
  workshop: 'Workshop',
  seminar: 'Seminar',
  other: 'Other',
};

// Date tile colour per category, using the existing tone classes
const CATEGORY_TONES = {
  technology: 'tone-cobalt',
  sports: 'tone-coral',
  'e-gaming': 'tone-indigo',
  cultural: 'tone-sun',
  music: 'tone-coral',
  workshop: 'tone-lavender',
  seminar: 'tone-lavender',
  other: 'tone-navy',
};

const dayOf = (value) =>
  new Intl.DateTimeFormat('en-PK', { day: 'numeric', timeZone: PKT }).format(new Date(value));

const monthOf = (value) =>
  new Intl.DateTimeFormat('en-PK', { month: 'short', timeZone: PKT })
    .format(new Date(value))
    .toUpperCase();

function SkeletonRow() {
  return (
    <li className="up-skel" aria-hidden="true">
      <span className="up-skel-date" />
      <span className="up-skel-text">
        <span className="up-skel-bar is-wide" />
        <span className="up-skel-bar" />
      </span>
    </li>
  );
}

export default function UpcomingEvents() {
  const [state, setState] = useState({ status: 'loading', events: [], message: '' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        // Approved events that have not ended yet, soonest start first
        const data = await apiRequest(`/api/events?upcoming=true&limit=${LIMIT}`);
        if (!cancelled) {
          setState({ status: 'ready', events: data.events || [], message: '' });
        }
      } catch (err) {
        if (!cancelled) {
          setState({
            status: 'error',
            events: [],
            message:
              err instanceof ApiError ? err.message : 'We could not load upcoming events.',
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = () => {
    setState({ status: 'loading', events: [], message: '' });
    setAttempt((count) => count + 1);
  };

  let body;

  if (state.status === 'loading') {
    body = (
      <ul className="up-list" aria-busy="true" aria-label="Loading upcoming events">
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </ul>
    );
  } else if (state.status === 'error') {
    body = (
      <div className="up-error" role="alert">
        <span>{state.message}</span>
        <button type="button" className="btn btn-ghost" onClick={retry}>
          Try again
        </button>
      </div>
    );
  } else if (state.events.length === 0) {
    body = (
      <div className="up-empty">
        <span className="up-empty-ticket" aria-hidden="true">
          <span>Soon</span>
        </span>
        <h3 className="up-empty-title">The calendar is wide open</h3>
        <p className="up-empty-text">
          No approved events are scheduled yet. New campus events appear here as soon as they are approved.
        </p>
        <div className="up-empty-actions">
          <Link href="/events" className="btn btn-primary">
            Browse all events
          </Link>
        </div>
      </div>
    );
  } else {
    body = (
      <ul className="up-list">
        {state.events.map((event) => (
          <li key={event._id}>
            <Link href={`/events/${event._id}`} className="up-row">
              <span className={`up-date ${CATEGORY_TONES[event.category] || 'tone-navy'}`}>
                <span className="up-day">{dayOf(event.startDate)}</span>
                <span className="up-mon">{monthOf(event.startDate)}</span>
              </span>
              <span>
                <span className="up-title">{event.title} </span>
                <span className="up-venue" style={{ display: 'block' }}>
                  {event.venue}
                </span>
              </span>
              <span className="pill">{CATEGORY_LABELS[event.category] || 'Campus'}</span>
              <span className="up-go">View details</span>
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="section" id="upcoming" aria-labelledby="up-title">
      <div className="wrap">
        <div className="section-head">
          <div>
            <h2 id="up-title" className="section-title">Coming up next</h2>
            <p className="section-sub">
              Mark your calendar and make room for what is next on campus.
            </p>
          </div>
          <Link href="/events" className="text-link">Browse the full list</Link>
        </div>
        {body}
      </div>
    </section>
  );
}