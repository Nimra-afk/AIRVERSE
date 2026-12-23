import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import FeaturedPosters from '../components/FeaturedPosters';
import Categories from '../components/Categories';
import UpcomingEvents from '../components/UpcomingEvents';
import PastEvents from '../components/PastEvents';
import Footer from '../components/Footer';

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Navbar />
      <main id="main">
        <Hero />
        <FeaturedPosters />
        <Categories />
        <UpcomingEvents />
        <PastEvents />
      </main>
      <Footer />
    </>
  );
}