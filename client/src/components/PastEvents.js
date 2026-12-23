'use client';

import { useEffect, useState } from 'react';
import { apiRequest, ApiError } from '../lib/api';
import EventCard from './EventCard';
import '../styles/student.css';
import '../styles/upcoming.css';

const LIMIT = 6;

export default function PastEvents() {
  const [state, setState] = useState({ status: 'loading', events: [], message: '' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        // Approved events whose end time has passed, most recently ended first
        const data = await apiRequest(`/api/events?past=true&limit=${LIMIT}`);
        if (!cancelled) {
          setState({ status: 'ready', events: data.events || [], message: '' });
        }
      } catch (err) {
        if (!cancelled) {
          setState({
            status: 'error',
            events: [],
            message: err instanceof ApiError ? err.message : 'We could not load past events.',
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
    body = <p className="st-status" aria-busy="true">Loading past events...</p>;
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
          <span>Archive</span>
        </span>
        <h3 className="up-empty-title">The story is still being written</h3>
        <p className="up-empty-text">
          Events that have wrapped up will be archived here, with their details, once they end.
        </p>
      </div>
    );
  } else {
    body = (
      <div className="st-grid">
        {state.events.map((event) => (
          <EventCard key={event._id} event={event} />
        ))}
      </div>
    );
  }

  return (
    <section className="section" id="past-events" aria-labelledby="past-title">
      <div className="wrap">
        <div className="section-head">
          <div>
            <h2 id="past-title" className="section-title">Past events</h2>
            <p className="section-sub">Look back at what happened on campus.</p>
          </div>
        </div>
        {body}
      </div>
    </section>
  );
}