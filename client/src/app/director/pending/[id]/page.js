'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '../../../../components/Navbar';
import { directorApi, ApiError } from '../../../../lib/api';
import { clearSession } from '../../../../lib/auth';
import { formatDateTime, formatDay, formatTime } from '../../../../lib/format';
import { useRoleSession } from '../../../../lib/useRoleSession';
import '../../../../styles/student.css';
import '../../../../styles/director.css';

const MAX_REASON = 1000;

const STATUS_LABELS = {
  pending_approval: 'Pending approval',
  approved: 'Approved',
  rejected: 'Rejected',
};

export default function ReviewRequestPage() {
  const { id } = useParams();
  const router = useRouter();
  const { session, ready } = useRoleSession('admin');

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [banner, setBanner] = useState(null); // { type: 'success' | 'error', text }
  const [dialog, setDialog] = useState(null); // 'approve' | 'reject' | null
  const [reason, setReason] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [busy, setBusy] = useState(false);

  // The pending endpoint returns every request, so the review page finds its event there.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    (async () => {
      try {
        const data = await directorApi.listPending(session.token);
        if (cancelled) return;
        setEvent((data.events || []).find((item) => item._id === id) || null);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          router.replace('/login');
          return;
        }
        setLoadError(err instanceof ApiError ? err.message : 'Could not load this request.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, session, id, router]);

  // Escape closes the dialog, unless a request is in progress
  useEffect(() => {
    if (!dialog) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) closeDialog();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // closeDialog only reads state setters, so it is safe to omit from the dependencies
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialog, busy]);

  if (!ready) return null;

  const closeDialog = () => {
    if (busy) return;
    setDialog(null);
    setReason('');
    setDialogError('');
  };

  const openDialog = (type) => {
    setBanner(null);
    setDialogError('');
    setReason('');
    setDialog(type);
  };

  const redirectIfExpired = (err) => {
    if (err instanceof ApiError && err.status === 401) {
      clearSession();
      router.replace('/login');
      return true;
    }
    return false;
  };

  const handleApprove = async () => {
    setBusy(true);
    setDialogError('');
    try {
      const data = await directorApi.approveEvent(id, session.token);
      setEvent((prev) => ({ ...prev, status: 'approved' }));
      setBanner({
        type: 'success',
        text: data.message || 'Event approved. It is now visible to students.',
      });
      setDialog(null);
    } catch (err) {
      if (redirectIfExpired(err)) return;
      setDialogError(err instanceof ApiError ? err.message : 'Approval failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    const trimmed = reason.trim();
    if (!trimmed) {
      setDialogError('Write a reason so the organizer knows what to fix.');
      return;
    }
    if (trimmed.length > MAX_REASON) {
      setDialogError(`The reason must be ${MAX_REASON} characters or fewer.`);
      return;
    }

    setBusy(true);
    setDialogError('');
    try {
      const data = await directorApi.rejectEvent(id, trimmed, session.token);
      setEvent((prev) => ({ ...prev, status: 'rejected', rejectionReason: trimmed }));
      setBanner({
        type: 'success',
        text: data.message || 'Event rejected. The organizer can see your reason and resubmit.',
      });
      setDialog(null);
      setReason('');
    } catch (err) {
      if (redirectIfExpired(err)) return;
      setDialogError(err instanceof ApiError ? err.message : 'Rejection failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const isPending = event?.status === 'pending_approval';
  const isPaid = event?.eventType === 'paid';

  return (
    <>
      <Navbar />
      <main className="st-wrap st-page">
        <Link href="/director/pending" className="text-link dr-back">← Pending requests</Link>

        {banner && (
          <p className={`dr-banner is-${banner.type}`} role="status">{banner.text}</p>
        )}

        {loadError && <p className="st-error" role="alert">{loadError}</p>}

        {loading ? (
          <p className="st-status">Loading request...</p>
        ) : !event ? (
          <div className="st-empty">
            <span className="st-empty-orb" aria-hidden="true" />
            <h2 className="st-empty-title">Request not found</h2>
            <p className="st-empty-text">
              It may have already been reviewed, or the link is out of date.
            </p>
            <Link href="/director/pending" className="btn btn-ghost">Back to requests</Link>
          </div>
        ) : (
          <div className="dr-detail">
            <section className="dr-main">
              <span className="dr-chip">{event.category?.replace(/-/g, ' ')}</span>
              <h1 className="dr-title">{event.title}</h1>
              {event.organizer && (
                <p className="dr-organizer">
                  Submitted by {event.organizer.name}
                  {event.organizer.email ? ` (${event.organizer.email})` : ''}
                </p>
              )}
              <p className="dr-description">{event.description}</p>
            </section>

            <aside className="dr-panel" aria-label="Event details and decision">
              <span className={`dr-status is-${event.status === 'approved' ? 'approved' : event.status === 'rejected' ? 'rejected' : 'pending'}`}>
                {STATUS_LABELS[event.status] || event.status}
              </span>

              <dl className="dr-facts">
                <div>
                  <dt>Date</dt>
                  <dd>{formatDay(event.startDate)}</dd>
                </div>
                <div>
                  <dt>Time</dt>
                  <dd>
                    {event.endDate
                      ? `${formatTime(event.startDate)} – ${formatTime(event.endDate)}`
                      : formatTime(event.startDate)}
                  </dd>
                </div>
                <div>
                  <dt>Venue</dt>
                  <dd>{event.venue || 'Not set'}</dd>
                </div>
                <div>
                  <dt>Entry</dt>
                  <dd className={isPaid ? 'is-paid' : ''}>{isPaid ? `Rs. ${event.price}` : 'Free'}</dd>
                </div>
                <div>
                  <dt>Registration deadline</dt>
                  <dd>{formatDateTime(event.registrationDeadline)}</dd>
                </div>
                <div>
                  <dt>Capacity</dt>
                  <dd>{event.capacity != null ? `${event.capacity} seats` : 'Not set'}</dd>
                </div>
                <div>
                  <dt>Registration type</dt>
                  <dd>
                    {event.registrationType === 'team'
                      ? `Team of ${event.teamSize ?? '?'}`
                      : 'Individual'}
                  </dd>
                </div>
              </dl>

              {event.status === 'rejected' && event.rejectionReason && (
                <div className="dr-reason-box">
                  <strong>Your rejection reason:</strong> {event.rejectionReason}
                </div>
              )}

              {isPending && (
                <div className="dr-decision">
                  <div className="dr-buttons">
                    <button type="button" className="btn btn-primary" onClick={() => openDialog('approve')}>
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost dr-reject-btn"
                      onClick={() => openDialog('reject')}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}
      </main>

      {dialog === 'approve' && event && (
        <div className="dr-overlay" role="presentation" onClick={closeDialog}>
          <div
            className="dr-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dr-approve-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="dr-approve-title" className="dr-dialog-title">Approve this event?</h2>
            <p className="dr-dialog-text">
              <strong>{event.title}</strong> will appear on the student events page straight away, and
              students can start registering.
            </p>
            {dialogError && <p className="dr-dialog-error" role="alert">{dialogError}</p>}
            <div className="dr-dialog-actions">
              <button type="button" className="btn btn-ghost" onClick={closeDialog} disabled={busy}>
                Not yet
              </button>
              <button type="button" className="btn btn-primary" onClick={handleApprove} disabled={busy}>
                {busy ? 'Approving...' : 'Yes, approve'}
              </button>
            </div>
          </div>
        </div>
      )}

      {dialog === 'reject' && event && (
        <div className="dr-overlay" role="presentation" onClick={closeDialog}>
          <div
            className="dr-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dr-reject-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="dr-reject-title" className="dr-dialog-title">Reject this event?</h2>
            <p className="dr-dialog-text">
              The organizer will see your reason and can edit and resubmit the event.
            </p>
            <label className="dr-count-chars" htmlFor="dr-reason" style={{ justifySelf: 'stretch' }}>
              Rejection reason (required)
            </label>
            <textarea
              id="dr-reason"
              className="dr-textarea"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setDialogError('');
              }}
              maxLength={MAX_REASON}
              placeholder="For example: the venue is not confirmed, or the registration deadline is too late."
            />
            <span className="dr-count-chars">{reason.trim().length} / {MAX_REASON}</span>
            {dialogError && <p className="dr-dialog-error" role="alert">{dialogError}</p>}
            <div className="dr-dialog-actions">
              <button type="button" className="btn btn-ghost" onClick={closeDialog} disabled={busy}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary dr-danger"
                onClick={handleReject}
                disabled={busy}
              >
                {busy ? 'Rejecting...' : 'Reject event'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}