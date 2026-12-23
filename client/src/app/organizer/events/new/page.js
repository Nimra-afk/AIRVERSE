'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '../../../../components/Navbar';
import {
  EMPTY_FORM,
  EventFormFields,
  STATUS_LABELS,
  buildEventBody,
  validateForm,
} from '../../../../components/EventForm';
import { organizerApi, ApiError } from '../../../../lib/api';
import { clearSession } from '../../../../lib/auth';
import { useRoleSession } from '../../../../lib/useRoleSession';
import '../../../../styles/student.css';
import '../../../../styles/organizer.css';

export default function CreateEventPage() {
  const router = useRouter();
  const { session, ready } = useRoleSession('organizer');

  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [created, setCreated] = useState(null); // event returned by the API
  const [submitting, setSubmitting] = useState(false);

  if (!ready) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const redirectIfExpired = (err) => {
    if (err instanceof ApiError && err.status === 401) {
      clearSession();
      router.replace('/login');
      return true;
    }
    return false;
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');

    const errors = validateForm(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const data = await organizerApi.createEvent(buildEventBody(form), session.token);
      setCreated(data.event);
    } catch (err) {
      if (redirectIfExpired(err)) return;
      setFormError(err instanceof ApiError ? err.message : 'Could not create the event.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForApproval = async () => {
    setFormError('');
    setSubmitting(true);
    try {
      const data = await organizerApi.submitEvent(created._id, session.token);
      setCreated((prev) => ({
        ...prev,
        status: data.event?.status || 'pending_approval',
      }));
    } catch (err) {
      if (redirectIfExpired(err)) return;
      setFormError(err instanceof ApiError ? err.message : 'Could not submit the event.');
    } finally {
      setSubmitting(false);
    }
  };

  const startNew = () => {
    setCreated(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormError('');
  };

  return (
    <>
      <Navbar />
      <main className="st-wrap st-page">
        <header className="st-page-head">
          <Link href="/organizer" className="text-link st-back">← Organizer dashboard</Link>
          <p className="st-eyebrow">Create</p>
          <h1 className="st-page-title">New event</h1>
          <p className="st-page-sub">Save it as a draft, then submit it for approval.</p>
        </header>

        {formError && <p className="st-error" role="alert">{formError}</p>}

        {created ? (
          <section className="org-success" aria-live="polite">
            <p className="org-status-pill">{STATUS_LABELS[created.status] || created.status}</p>
            <h2 className="org-success-title">{created.title}</h2>
            <p className="org-success-text">
              {created.status === 'draft'
                ? 'Your draft is saved. Submit it when it is ready for the director to review.'
                : 'Your event is with the director. You will see it on the site once it is approved.'}
            </p>
            <div className="org-actions-row">
              {created.status === 'draft' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSubmitForApproval}
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : 'Submit for approval'}
                </button>
              )}
              <button type="button" className="btn btn-ghost" onClick={startNew}>
                Create another
              </button>
              <Link href="/organizer/events" className="btn btn-ghost">My events</Link>
            </div>
          </section>
        ) : (
          <form className="org-form" onSubmit={handleCreate} noValidate>
            <EventFormFields form={form} errors={fieldErrors} onChange={handleChange} />

            <div className="org-actions-row">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving draft...' : 'Save as draft'}
              </button>
              <Link href="/organizer" className="btn btn-ghost">Cancel</Link>
            </div>
          </form>
        )}
      </main>
    </>
  );
}