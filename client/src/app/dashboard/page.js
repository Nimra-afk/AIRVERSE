'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import EventCard from '../../components/EventCard';
import { eventsApi, ApiError } from '../../lib/api';
import { useStudentSession } from '../../lib/useStudentSession';
import '../../styles/student.css';

export default function StudentDashboardPage() {
  const { session, ready } = useStudentSession();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    (async () => {
      try {
        // The API returns approved events, soonest first.
        // The first three are "Coming up"; the next three are "Featured".
        const data = await eventsApi.list({ limit: 6 });
        if (!cancelled) setEvents(data.events || []);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Could not load events.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready]);

  if (!ready) return null;

  const firstName = session.user?.name?.split(' ')[0] || 'there';
  const upcoming = events.slice(0, 3);
  const featured = events.slice(3, 6);

  return (
    <>
      <Navbar />
      <main className="st-wrap st-page">
        <section className="st-welcome">
          <p className="st-eyebrow">Your dashboard</p>
          <h1 className="st-page-title">Hey, {firstName}.</h1>
          <p className="st-page-sub">Here is what is happening on campus this week.</p>
          <div className="st-quick">
            <Link href="/events" className="btn btn-primary">Browse events</Link>
            <Link href="/my-registrations" className="btn btn-ghost">My registrations</Link>
          </div>
        </section>

        {error && <p className="st-error" role="alert">{error}</p>}

        {loading ? (
          <p className="st-status">Loading events...</p>
        ) : (
          <>
            <section className="st-block" aria-labelledby="upcoming-title">
              <div className="st-block-head">
                <h2 id="upcoming-title" className="section-title">Coming up</h2>
                <Link href="/events" className="text-link">See all</Link>
              </div>
              {upcoming.length > 0 ? (
                <div className="st-grid">
                  {upcoming.map((event) => (
                    <EventCard key={event._id} event={event} />
                  ))}
                </div>
              ) : (
                <div className="st-empty">
                  <span className="st-empty-orb" aria-hidden="true" />
                  <h3 className="st-empty-title">The calendar is quiet</h3>
                  <p className="st-empty-text">
                    No approved events yet. Check back soon, or browse the full list.
                  </p>
                </div>
              )}
            </section>

            {featured.length > 0 && (
              <section className="st-block" aria-labelledby="featured-title">
                <div className="st-block-head">
                  <h2 id="featured-title" className="section-title">Featured for you</h2>
                </div>
                <div className="st-grid">
                  {featured.map((event) => (
                    <EventCard key={event._id} event={event} featured />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </>
  );
}