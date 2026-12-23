import { Bricolage_Grotesque, DM_Sans } from 'next/font/google';
import './globals.css';
import '../styles/hero.css';
import '../styles/sections.css';
import '../styles/auth.css';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-bricolage',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dmsans',
  display: 'swap',
});

export const metadata = {
  title: 'AIRVERSE | Your Campus. Your Universe.',
  description:
    'Discover events, connect with your campus and make every moment count at Air University.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${dmSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}