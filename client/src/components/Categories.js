import Link from 'next/link';
import CategoryArt from './CategoryArt';

// "slug" matches the category values used by the backend API
const categories = [
  { slug: 'technology', art: 'technology', name: 'Technology', hint: 'Hackathons, talks, demos', tone: 'tone-cobalt' },
  { slug: 'sports', art: 'sports', name: 'Sports', hint: 'Cups, trials, match days', tone: 'tone-sun' },
  { slug: 'e-gaming', art: 'gaming', name: 'E-gaming', hint: 'Leagues and LAN nights', tone: 'tone-indigo' },
  { slug: 'cultural', art: 'culture', name: 'Culture', hint: 'Showcases and open mics', tone: 'tone-lavender' },
  { slug: 'music', art: 'music', name: 'Music', hint: 'Concerts and jam sessions', tone: 'tone-coral' },
  { slug: 'workshop', art: 'workshop', name: 'Workshops', hint: 'Learn by making', tone: 'tone-navy' },
];

export default function Categories() {
  return (
    <section className="section" id="categories" aria-labelledby="cat-title">
      <div className="wrap">
        <div className="section-head">
          <div>
            <h2 id="cat-title" className="section-title">Find your kind of event</h2>
            <p className="section-sub">Pick a category to see what is coming up.</p>
          </div>
        </div>
        <div className="cats">
          {categories.map((c) => (
            <Link key={c.slug} href={`/events?category=${c.slug}`} className={`cat ${c.tone}`}>
              <CategoryArt name={c.art} />
              <h3 className="cat-name">{c.name}</h3>
              <p className="cat-hint">{c.hint}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}