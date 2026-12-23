'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '../../components/Navbar';
import { organizerApi, ApiError } from '../../lib/api';
import { clearSession } from '../../lib/auth';
import { useRoleSession } from '../../lib/useRoleSession';
import '../../styles/student.css';
import '../../styles/organizer.css';
import '../../styles/organizer-manage.css';

const STEPS = [
  { title: 'Draft', text: 'Create the event. It stays private to you until you submit it.' },
  { title: 'Submit', text: 'Send it to the director for review when it is ready.' },
  { title: 'Review', text: 'The director approves or rejects it. Approved events appear to students.' },
];

const COUNTS = [
  { key: 'draft', label: 'Drafts' },
  { key: 'pending_approval', label: 'Pending approval' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];

export default function OrganizerDashboardPage() {
  const router = useRouter();
  const { session, ready } = useRoleSession('organizer');

  const [events, setEvents] = useState(null); // null while loading
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    (async () => {
      try {
        const data = await organizerApi.listMine(session.token);
        if (!cancelled) setEvents(data.events || []);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          router.replace('/login');
          return;
        }
        setError(err instanceof ApiError ? err.message : 'Could not load your events.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, session, router]);

  if (!ready) return null;

  const firstName = session.user?.name?.split(' ')[0] || 'there';

  const countFor = (key) =>
    events === null ? '—' : events.filter((event) => event.status === key).length;

  return (
    <>
      <Navbar />
      <main className="st-wrap st-page">
        <section className="st-welcome">
          <p className="st-eyebrow">Organizer dashboard</p>
          <h1 className="st-page-title">Welcome, {firstName}.</h1>
          <p className="st-page-sub">Plan your society's next event and send it for approval.</p>
        </section>

        {error && <p className="st-error" role="alert">{error}</p>}

        <section className="om-counts" aria-label="Event counts">
          <div className="om-count">
            <span className="om-count-number">{events === null ? '—' : events.length}</span>
            <span className="om-count-label">All events</span>
          </div>
          {COUNTS.map((item) => (
            <div key={item.key} className={`om-count is-${item.key}`}>
              <span className="om-count-number">{countFor(item.key)}</span>
              <span className="om-count-label">{item.label}</span>
            </div>
          ))}
        </section>

        <section className="org-actions" aria-label="Quick actions">
          <Link href="/organizer/events/new" className="org-action is-primary">
            <span className="org-action-kicker">Start here</span>
            <span className="org-action-title">Create an event</span>
            <span className="org-action-text">Title, date, venue, capacity and pricing.</span>
          </Link>

          <Link href="/organizer/events" className="org-action is-primary">
            <span className="org-action-kicker">Your events</span>
            <span className="org-action-title">Manage my events</span>
            <span className="org-action-text">Edit drafts, resubmit rejected events and track approvals.</span>
          </Link>
        </section>

        <section className="org-block" aria-labelledby="steps-title">
          <h2 id="steps-title" className="section-title">How approval works</h2>
          <ol className="org-steps">
            {STEPS.map((step, index) => (
              <li key={step.title} className="org-step">
                <span className="org-step-number">{index + 1}</span>
                <h3 className="org-step-title">{step.title}</h3>
                <p className="org-step-text">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </>
  );
}