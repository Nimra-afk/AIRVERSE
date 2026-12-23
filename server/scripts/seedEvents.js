// Seeds the four approved demo events from the campus posters.
// Run from the server folder:  node scripts/seedEvents.js
// Optional: set SEED_ORGANIZER_EMAIL in server/.env to choose the organizer.
// Otherwise the first admin user is used as the organizer.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Event = require('../models/Event');
const User = require('../models/User');

// Lines marked ASSUMED are not visible on the posters. Edit them here if needed.
const EVENTS = [
  {
    title: 'AIrHack',
    description:
      'A campus hackathon by AUCYS and AUCIS. Fill in the form, pay by EasyPaisa, and send the screenshot on WhatsApp to register.',
    category: 'technology',
    eventType: 'paid',
    price: 2000, // poster says Rs. 2,000 per team
    registrationType: 'individual', // ASSUMED: team registration is not supported by the backend yet
    startDate: new Date('2026-12-11T10:00:00+05:00'),
    endDate: new Date('2026-12-11T13:00:00+05:00'),
    registrationDeadline: new Date('2026-12-10T23:59:00+05:00'),
    venue: 'Air University, Kharian Campus', // ASSUMED
    capacity: 100, // ASSUMED
  },
  {
    title: 'Retro Mehfil',
    description:
      'An evening of retro music, food stalls, live BBQ, cultural dance, Bhangra and dhol. Open to 1st, 2nd and 3rd semester students. Organized by the Talent Hunt Society and the Entrepreneurial Society.',
    category: 'cultural',
    eventType: 'free',
    registrationType: 'individual',
    startDate: new Date('2026-12-26T14:00:00+05:00'), // ASSUMED: "This Saturday" on the poster
    endDate: new Date('2026-12-26T18:00:00+05:00'), // ASSUMED
    venue: 'Air University, Kharian Campus',
    capacity: 150, // ASSUMED
  },
  {
    title: 'Air Sports Fest S3',
    description:
      'Day 1 of Air Sports Fest, organized by the AU Sports, E-Gaming and Adventure Club. Badminton, table tennis, tug of war and more.',
    category: 'sports',
    eventType: 'free',
    registrationType: 'individual',
    startDate: new Date('2026-11-23T09:00:00+05:00'), // ASSUMED time
    endDate: new Date('2026-11-23T17:00:00+05:00'), // ASSUMED time
    venue: 'Air University, Kharian Campus',
    capacity: 200, // ASSUMED
  },
  {
    title: 'Celebrating Sustainability',
    description:
      'Air University celebrates sustainability with activities linked to the UI GreenMetric ranking.',
    category: 'other',
    eventType: 'free',
    registrationType: 'individual',
    startDate: new Date('2026-12-28T10:00:00+05:00'), // ASSUMED: date not readable on poster
    endDate: new Date('2026-12-28T13:00:00+05:00'), // ASSUMED
    venue: 'Air University, Kharian Campus', // ASSUMED
    capacity: 150, // ASSUMED
  },
];

async function seed() {
  await connectDB();

  const organizer = await User.findOne(
    process.env.SEED_ORGANIZER_EMAIL
      ? { email: process.env.SEED_ORGANIZER_EMAIL.toLowerCase().trim() }
      : { role: 'admin' }
  );
  if (!organizer) {
    throw new Error(
      'No organizer found. Create an admin first with scripts/seedAdmin.js, or set SEED_ORGANIZER_EMAIL.'
    );
  }

  let created = 0;
  let skipped = 0;

  for (const data of EVENTS) {
    const exists = await Event.findOne({ title: data.title });
    if (exists) {
      skipped += 1;
      console.log(`Skipped (already exists): ${data.title}`);
      continue;
    }

    await Event.create({
      ...data,
      organizer: organizer._id,
      status: 'approved',
      reviewedBy: organizer._id,
      reviewedAt: new Date(),
    });
    created += 1;
    console.log(`Created: ${data.title}`);
  }

  console.log(`Done. Created ${created}, skipped ${skipped}.`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.connection.close());