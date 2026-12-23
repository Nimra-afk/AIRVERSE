import Navbar from './Navbar';
import HoloPass from './HoloPass';

// The frame shared by the signup, login and verification pages:
// the site navigation, a navy brand panel with the holographic pass, and the form card.
export default function AuthShell({ title, intro, artTitle, artText, children }) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="auth-page">
        <section className="auth-art">
          <h2 className="auth-art-title">{artTitle}</h2>
          <p className="auth-art-text">{artText}</p>
          <HoloPass />
        </section>

        <div className="auth-panel">
          <div className="auth-card">
            <h1 className="auth-title">{title}</h1>
            {intro && <p className="auth-intro">{intro}</p>}
            {children}
          </div>
        </div>
      </main>
    </>
  );
}