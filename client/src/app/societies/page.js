'use client';

import Image from 'next/image';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import '../../styles/student.css';
import '../../styles/societies.css';

// Six Air University societies. Logos live in client/public/societies/.
const SOCIETIES = [
  {
    name: 'Language Spectrum Club',
    logo: '/societies/language-spectrum-club.png',
    accent: 'var(--cobalt)',
  },
  {
    name: 'Kharian Campus Music Society (AUMUS)',
    logo: '/societies/kharian-music-society.png',
    accent: 'var(--sun)',
  },
  {
    name: 'AU Sports, E-Gaming & Adventure Club',
    logo: '/societies/sports-egaming-adventure.png',
    accent: 'var(--coral)',
  },
  {
    name: 'Culture & Arts Society',
    logo: '/societies/culture-arts-society.png',
    accent: 'var(--lavender)',
  },
  {
    name: 'Media Society',
    logo: '/societies/media-society.png',
    accent: 'var(--indigo)',
  },
  {
    name: 'The Alphas',
    logo: '/societies/the-alphas.png',
    accent: 'var(--cobalt)',
  },
];

export default function SocietiesPage() {
  return (
    <>
      <Navbar />
      <main className="st-wrap st-page">
        <header className="st-page-head">
          <p className="st-eyebrow">Campus clubs</p>
          <h1 className="st-page-title">Societies</h1>
          <p className="st-page-sub">The student societies and clubs at Air University, Kharian Campus.</p>
        </header>

        <section className="soc-grid" aria-label="Societies">
          {SOCIETIES.map((society) => (
            <article
              key={society.name}
              className="soc-card"
              style={{ '--accent': society.accent }}
            >
              <div className="soc-logo">
                <Image
                  src={society.logo}
                  alt={`${society.name} logo`}
                  fill
                  sizes="(max-width: 560px) 80vw, (max-width: 900px) 40vw, 320px"
                />
              </div>
              <h2 className="soc-name">{society.name}</h2>
            </article>
          ))}
        </section>
      </main>
      <Footer />
    </>
  );
}