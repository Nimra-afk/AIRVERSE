import Link from 'next/link';

const PKT = 'Asia/Karachi';

// Each category gets one accent color. Unknown categories fall back to indigo.
const ACCENTS = {
  technology: 'var(--cobalt)',
  sports: 'var(--coral)',
  'e-gaming': 'var(--indigo)',
  cultural: 'var(--sun)',
  music: 'var(--coral)',
  workshop: 'var(--lavender)',
  seminar: 'var(--lavender)',
  other: 'var(--muted)',
};

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-PK', {
        timeZone: PKT,
        weekday: 'short',
        day: 'numeric',
        month: 'short',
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

export default function EventCard({ event, featured = false }) {
  const accent = ACCENTS[event.category] || 'var(--indigo)';
  const isPaid = event.eventType === 'paid';
  const label = event.category ? event.category.replace(/-/g, ' ') : 'campus';

  return (
    <Link
      href={`/events/${event._id}`}
      className={`st-card${featured ? ' is-featured' : ''}`}
      style={{ '--accent': accent }}
    >
      <div className="st-card-top">
        <span className="st-chip">{label}</span>
        <span className={`st-price${isPaid ? ' is-paid' : ''}`}>
          {isPaid ? `Rs. ${event.price}` : 'Free'}
        </span>
      </div>
      <p className="st-card-date">{formatDate(event.startDate)}</p>
      <h3 className="st-card-title">{event.title}</h3>
      <p className="st-card-meta">
        {[formatTime(event.startDate), event.venue || 'Venue TBA']
          .filter(Boolean)
          .join(' · ')}
      </p>
    </Link>
  );
}