import Link from 'next/link';
import Image from 'next/image';
import { posterRows } from '../data/sampleEvents';

export default function FeaturedPosters() {
  return (
    <section className="section" id="featured" aria-labelledby="featured-title">
      <div className="wrap">
        <div className="section-head">
          <div>
            <h2 id="featured-title" className="section-title">Around campus</h2>
            <p className="section-sub">
              Highlights from Air University societies and clubs.
            </p>
          </div>
          <Link href="/events" className="text-link">See all events</Link>
        </div>

        {posterRows.map((row, i) => (
          <div className="poster-row" key={i}>
            {row.map((p) => (
              <Link
                key={p.id}
                href="/events"
                className="poster"
                style={{ '--ar': p.ratio, '--plate': p.plate, '--r': p.radius, '--tilt': p.tilt }}
                aria-label={`${p.title}, ${p.category}, by ${p.by}`}
              >
                <span className="poster-frame">
                  <Image
                    className="poster-img"
                    src={p.src}
                    alt={p.alt}
                    fill
                    sizes="(max-width: 700px) 100vw, 50vw"
                  />
                  <span className="poster-shine" aria-hidden="true" />
                  <span className="poster-cta" aria-hidden="true">View event</span>
                </span>
                <span className="poster-caption">
                  <span className="poster-title">{p.title}</span>
                  <span className="poster-meta">
                    <span className="chip chip-soft">{p.category}</span>
                    <span className="poster-by">{p.by}</span>
                  </span>
                </span>
              </Link>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}