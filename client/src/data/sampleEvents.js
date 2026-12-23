// Featured posters from campus societies. "ratio" is the image width divided by
// its height, which lets each row of posters line up at an equal height with no cropping.
export const posterRows = [
  [
    {
      id: 'airhack',
      src: '/posters/airhack.jpg',
      ratio: 0.8429,
      alt: 'AIrHack hackathon registration poster by AUCYS and AUCIS',
      category: 'Technology',
      title: 'AIrHack',
      by: 'AUCYS and AUCIS',
      plate: '#7450d9',
      radius: '28px 28px 84px 28px',
      tilt: '-1.2deg',
    },
    {
      id: 'mehfil',
      src: '/posters/retro-mehfil.jpg',
      ratio: 0.7923,
      alt: 'Retro Mehfil poster with a dhol, gramophone and lantern',
      category: 'Culture',
      title: 'Retro Mehfil',
      by: 'Talent Hunt Society and Entrepreneurial Society',
      plate: '#f5c85b',
      radius: '84px 28px 28px 28px',
      tilt: '1.2deg',
    },
  ],
  [
    {
      id: 'sports',
      src: '/posters/sports-fest.jpg',
      ratio: 1,
      alt: 'Air Sports Fest S3 day one poster listing badminton, table tennis, arm wrestling and tug of war',
      category: 'Sports',
      title: 'Air Sports Fest S3',
      by: 'AU Sports, E-Gaming and Adventure Club',
      plate: '#ff8a76',
      radius: '28px 84px 28px 28px',
      tilt: '-1deg',
    },
    {
      id: 'green',
      src: '/posters/sustainability.jpg',
      ratio: 1.8626,
      alt: 'Air University sustainability celebration banner with a green globe and leaves',
      category: 'Campus news',
      title: 'Celebrating sustainability',
      by: 'Air University',
      plate: '#4269db',
      radius: '28px 28px 84px 28px',
      tilt: '1deg',
    },
  ],
];

// Clearly labelled sample content until the real API is connected.
export const upcomingEvents = [
  { id: 'u1', day: '14', month: 'Jan', title: 'Intro to UI design workshop', venue: 'Computer lab', category: 'Workshop', tone: 'tone-lavender' },
  { id: 'u2', day: '18', month: 'Jan', title: 'Gaming league finals', venue: 'Student lounge', category: 'E-gaming', tone: 'tone-indigo' },
  { id: 'u3', day: '22', month: 'Jan', title: 'Poetry and open mic evening', venue: 'Open-air stage', category: 'Culture', tone: 'tone-coral' },
  { id: 'u4', day: '27', month: 'Jan', title: 'Guest talk on careers in AI', venue: 'Seminar hall', category: 'Technology', tone: 'tone-cobalt' },
  { id: 'u5', day: '03', month: 'Feb', title: 'Sports day trials', venue: 'Sports ground', category: 'Sports', tone: 'tone-sun' },
];