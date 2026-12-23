import { redirect } from 'next/navigation';

// The signup form links to /verifyemail, but the page lives at /verify-email.
// This forwards every old link and keeps its query string (email and from).
export default async function VerifyEmailRedirect({ searchParams }) {
  const params = (await searchParams) || {};
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((item) => query.append(key, item));
    } else if (value !== undefined) {
      query.set(key, value);
    }
  });

  const queryString = query.toString();
  redirect(`/verify-email${queryString ? `?${queryString}` : ''}`);
}