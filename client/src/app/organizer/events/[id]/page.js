'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '../../../../components/Navbar';
import {
  EventFormFields,
  STATUS_LABELS,
  buildEventBody,
  formFromEvent,
  validateForm,
} from '../../../../components/EventForm';
import { organizerApi, ApiError } from '../../../../lib/api';
import { clearSession } from '../../../../lib/auth';
import { useRoleSession } from '../../../../lib/useRoleSession';
import '../../../../styles/student.css';
import '../../../../styles/organizer.css';
import '../../../../styles/organizer-manage.css';

const EDITABLE = ['draft', 'rejected'];

export default function EditEventPage() {
  const { id } = useParams();
  const router = useRouter();
  const { session, ready } = useRoleSession('organizer');

  const [event, setEvent] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const redirectIfExpired = (err) => {
    if (err instanceof ApiError && err.status === 401) {
      clearSession();
      router.replace('/login');
      return true;
    }
    return false;
  };

  // The API lists all of the organizer's events, so the edit page finds its event in that list.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    (async () => {
      try {
        const data = await organizerApi.listMine(session.token);
        if (cancelled) return;
        const found = (data.events || []).find((item) => item._id === id) || null;
        setEvent(found);
        if (found) setForm(formFromEvent(found));
      } catch (err) {
        if (cancelled || redirectIfExpired(err)) return;
        setFormError(err instanceof ApiError ? err.message : 'Could not load this event.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // redirectIfExpired is recreated on each render but only uses router, which is stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, session, id]);

  if (!ready) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  // Saves the changes. If submitAfter is true, also sends the event for approval.
  const persist = async ({ submitAfter }) => {
    setFormError('');
    setNotice('');

    const errors = validateForm(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const data = await organizerApi.updateEvent(id, buildEventBody(form), session.token);
      let updated = data.event;
      setEvent(updated);
      setForm(formFromEvent(updated));

      if (!submitAfter) {
        setNotice('Changes saved.');
        return;
      }

      // The changes are already saved, so a failed submit shows its own message
      try {
        await organizerApi.submitEvent(id, session.token);
        updated = { ...updated, status: 'pending_approval' };
        setEvent(updated);
        setNotice('Saved and sent to the director for approval.');
      } catch (err) {
        if (redirectIfExpired(err)) return;
        setFormError(
          `Your changes were saved, but submitting failed: ${
            err instanceof ApiError ? err.message : 'please try again.'
          }`
        );
      }
    } catch (err) {
      if (redirectIfExpired(err)) return;
      setFormError(err instanceof ApiError ? err.message : 'Could not save your changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForm = (e) => {
    e.preventDefault();
    persist({ submitAfter: false });
  };

  const canEdit = event && EDITABLE.includes(event.status);

  return (
    <>
      <Navbar />
      <main className="st-wrap st-page">
        <header className="st-page-head">
          <Link href="/organizer/events" className="text-link st-back">← My events</Link>
          <p className="st-eyebrow">Edit</p>
          <h1 className="st-page-title">{event?.title || 'Event'}</h1>
        </header>

        {formError && <p className="st-error" role="alert">{formError}</p>}
        {notice && <p className="om-banner is-success" role="status">{notice}</p>}

        {loading ? (
          <p className="st-status">Loading event...</p>
        ) : !event ? (
          <div className="st-empty">
            <span className="st-empty-orb" aria-hidden="true" />
            <h2 className="st-empty-title">Event not found</h2>
            <p className="st-empty-text">It may have been removed, or it does not belong to your account.</p>
            <Link href="/organizer/events" className="btn btn-ghost">Back to my events</Link>
          </div>
        ) : !canEdit ? (
          <div className="st-empty">
            <span className="st-empty-orb" aria-hidden="true" />
            <h2 className="st-empty-title">This event can't be edited</h2>
            <p className="st-empty-text">
              It is {(STATUS_LABELS[event.status] || event.status).toLowerCase()}. Only drafts and
              rejected events can be changed.
            </p>
            <Link href="/organizer/events" className="btn btn-ghost">Back to my events</Link>
          </div>
        ) : (
          <>
            {event.status === 'rejected' && (
              <div className="om-banner is-warning" role="status">
                <strong>Rejected.</strong>{' '}
                {event.rejectionReason
                  ? event.rejectionReason
                  : 'The director did not give a reason. Review the details and resubmit.'}
              </div>
            )}

            <form className="org-form" onSubmit={handleSubmitForm} noValidate>
              <EventFormFields form={form} errors={fieldErrors} onChange={handleChange} />

              <div className="org-actions-row">
                <button type="submit" className="btn btn-ghost" disabled={saving}>
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={saving}
                  onClick={() => persist({ submitAfter: true })}
                >
                  {event.status === 'rejected' ? 'Save and resubmit' : 'Save and submit for approval'}
                </button>
                <Link href="/organizer/events" className="btn btn-ghost">Cancel</Link>
              </div>
            </form>
          </>
        )}
      </main>
    </>
  );
}