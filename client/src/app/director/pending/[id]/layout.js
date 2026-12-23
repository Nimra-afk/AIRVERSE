import { Suspense } from 'react';

// Wrapping the page in Suspense lets Next.js prerender the shell,
// while the event id (read with useParams) loads when the page is requested.
export default function DirectorReviewLayout({ children }) {
  return (
    <Suspense fallback={<p className="st-status">Loading request...</p>}>
      {children}
    </Suspense>
  );
}