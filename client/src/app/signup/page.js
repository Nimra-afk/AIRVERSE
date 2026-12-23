import AuthShell from '../../components/AuthShell';
import SignupForm from '../../components/SignupForm';

export const metadata = { title: 'Sign up | AIRVERSE' };

export default function SignupPage() {
  return (
    <AuthShell
      title="Create your account"
      intro="Use your Air University student email to get your event pass."
      artTitle="Every event on campus, in one pass."
      artText="Sign up once, then register for events in a tap."
    >
      <SignupForm />
    </AuthShell>
  );
}