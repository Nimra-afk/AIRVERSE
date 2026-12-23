import Link from 'next/link';
import HoloPass from './HoloPass';

export default function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <h1 id="hero-title" className="hero-title">
            <span>Your Campus.</span>
            <span>Your Universe.</span>
          </h1>
          <p className="hero-lede">
            Discover events, connect with your campus and make every moment count.
          </p>
          <div className="hero-actions">
            <Link href="/events" className="btn btn-primary">
              Explore events
            </Link>
            <Link href="/signup" className="btn btn-ghost">
              Join with your student email
            </Link>
          </div>
          <p className="hero-note">Built for students, societies and university directors.</p>
        </div>
        <HoloPass />
      </div>
    </section>
  );
}