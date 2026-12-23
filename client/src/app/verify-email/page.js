import { Suspense } from 'react';
import VerifyEmailView from '../../components/VerifyEmailView';

export const metadata = { title: 'Verify your email | AIRVERSE' };

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailView />
    </Suspense>
  );
}