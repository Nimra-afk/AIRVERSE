'use client';

import { useEffect, useState } from 'react';
import Navbar from '../../components/Navbar';
import EventCard from '../../components/EventCard';
import { apiRequest, ApiError } from '../../lib/api';
import '../../styles/student.css';

const PAGE_SIZE = 50; // the largest page size the public API allows
const MAX_PAGES = 50; // safety limit so a bad response can't loop forever

// Each chip maps to one or more backend category values.
// "Learning" combines workshops and seminars, so it makes two requests and merges them.
const CATEGORIES = [
  { label: 'All', values: [] },
  { label: 'Technology', values: ['technology'] },
  { label: 'Sports', values: ['sports'] },
  { label: 'E-Gaming', values: ['e-gaming'] },
  { label: 'Culture', values: ['cultural'] },
  { label: 'Music', values: ['music'] },
  { label: 'Learning', values: ['workshop', 'seminar'] },
  { label: 'Other', values: ['other'] },
];

// Loads every page of approved events that have not ended yet, matching the filters.
async function fetchAllUpcoming({ category, search }) {
  const events = [];
  let page = 1;
  let totalPages = 1;

  do {
    const params = new URLSearchParams({
      upcoming: 'true',
      limit: String(PAGE_SIZE),
      page: String(page),
    });
    if (category) params.set('category', category);
    if (search) params.set('search', search);

    const data = await apiRequest(`/api/events?${params.toString()}`);
    events.push(...(data.events || []));
    // The API nests paging information under "pagination"
    totalPages = data.pagination?.totalPages || 1;
    page += 1;
  } while (page <= totalPages && page <= MAX_PAGES);

  return events;
}

export default function BrowseEventsPage() {
  const [activeLabel, setActiveLabel] = useState('All');
  const [search, setSearch] = useState('');
  const [state, setState] = useState({ status: 'loading', events: [], message: '' });
  const [attempt, setAttempt] = useState(0);

  // Waits 300ms after typing so the page doesn't call the API on every keystroke.
  useEffect(() => {
    let cancelled = false;
    const active = CATEGORIES.find((item) => item.label === activeLabel) || CATEGORIES[0];

    const timer = setTimeout(async () => {
      setState((prev) => ({ ...prev, status: 'loading', message: '' }));
      try {
        const trimmed = search.trim();
        const targets = active.values.length ? active.values : [''];

        const results = await Promise.all(
          targets.map((value) => fetchAllUpcoming({ category: value, search: trimmed }))
        );

        // Merge the results, remove duplicates, and sort soonest first
        const merged = new Map();
        results.flat().forEach((event) => merged.set(event._id, event));
        const sorted = [...merged.values()].sort(
          (a, b) => new Date(a.startDate) - new Date(b.startDate)
        );

        if (!cancelled) setState({ status: 'ready', events: sorted, message: '' });
      } catch (err) {
        if (!cancelled) {
          setState({
            status: 'error',
            events: [],
            message: err instanceof ApiError ? err.message : 'Could not load events.',
          });
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeLabel, search, attempt]);

  const clearFilters = () => {
    setActiveLabel('All');
    setSearch('');
  };

  const retry = () => setAttempt((count) => count + 1);

  let body;
  if (state.status === 'loading') {
    body = <p className="st-status">Loading events...</p>;
  } else if (state.status === 'error') {
    body = (
      <div className="st-error" role="alert">
        <span>{state.message}</span>{' '}
        <button type="button" className="btn btn-ghost" onClick={retry}>
          Try again
        </button>
      </div>
    );
  } else if (state.events.length === 0) {
    body = (
      <div className="st-empty">
        <span className="st-empty-orb" aria-hidden="true" />
        <h2 className="st-empty-title">Nothing matches just yet</h2>
        <p className="st-empty-text">
          Try a different category or a shorter search. New events land here
          as soon as societies publish them.
        </p>
        <button type="button" className="btn btn-ghost" onClick={clearFilters}>
          Show all events
        </button>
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
    <>
      <Navbar />
      <main className="st-wrap st-page">
        <header className="st-page-head">
          <p className="st-eyebrow">Discover</p>
          <h1 className="st-page-title">Browse events</h1>
          <p className="st-page-sub">Everything coming up across campus, from CTFs to Qawwali nights.</p>
        </header>

        <div className="st-toolbar">
          <input
            type="search"
            className="st-search"
            placeholder="Search by event title"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search events by title"
          />
          <div className="st-chips" role="tablist" aria-label="Filter by category">
            {CATEGORIES.map((item) => (
              <button
                key={item.label}
                type="button"
                role="tab"
                aria-selected={activeLabel === item.label}
                className={`st-filter${activeLabel === item.label ? ' is-active' : ''}`}
                onClick={() => setActiveLabel(item.label)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {body}
      </main>
    </>
  );
}