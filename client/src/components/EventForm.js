// Shared organizer form. Used by the create page and the edit page,
// so the field rules and the request body are defined once.

// Values must match the backend Event model's category enum.
export const CATEGORIES = [
  { value: 'technology', label: 'Technology' },
  { value: 'sports', label: 'Sports' },
  { value: 'e-gaming', label: 'E-Gaming' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'music', label: 'Music' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'seminar', label: 'Seminar' },
  { value: 'other', label: 'Other' },
];

export const EMPTY_FORM = {
  title: '',
  description: '',
  category: '',
  eventType: 'free',
  price: '',
  startAt: '',
  endAt: '',
  registrationDeadline: '',
  venue: '',
  capacity: '',
  registrationType: 'individual',
  teamSize: '',
};

export const STATUS_LABELS = {
  draft: 'Draft',
  pending_approval: 'Pending director approval',
  approved: 'Approved',
  rejected: 'Rejected',
};

const pad = (n) => String(n).padStart(2, '0');

// Converts an ISO date from the API into the "YYYY-MM-DDTHH:mm" value a datetime-local input needs
const toLocalInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

// Fills the form from an existing event (used by the edit page)
export function formFromEvent(event) {
  return {
    title: event.title || '',
    description: event.description || '',
    category: event.category || '',
    eventType: event.eventType || 'free',
    price: event.eventType === 'paid' ? String(event.price ?? '') : '',
    startAt: toLocalInput(event.startDate),
    endAt: toLocalInput(event.endDate),
    registrationDeadline: toLocalInput(event.registrationDeadline),
    venue: event.venue || '',
    capacity: event.capacity != null ? String(event.capacity) : '',
    registrationType: event.registrationType || 'individual',
    teamSize: event.teamSize != null ? String(event.teamSize) : '',
  };
}

// Client-side checks give instant feedback. The backend still validates everything.
export function validateForm(form) {
  const errors = {};
  if (!form.title.trim()) errors.title = 'Give your event a title.';
  if (!form.description.trim()) errors.description = 'Add a short description.';
  if (!form.category) errors.category = 'Choose a category.';
  if (!form.startAt) {
    errors.startAt = 'Pick a start date and time.';
  } else if (new Date(form.startAt) <= new Date()) {
    errors.startAt = 'The start must be in the future.';
  }
  if (!form.endAt) {
    errors.endAt = 'Pick an end date and time.';
  } else if (form.startAt && new Date(form.endAt) <= new Date(form.startAt)) {
    errors.endAt = 'The end must be after the start.';
  }
  if (
    form.registrationDeadline &&
    form.startAt &&
    new Date(form.registrationDeadline) > new Date(form.startAt)
  ) {
    errors.registrationDeadline = 'The deadline must be on or before the start.';
  }
  if (!form.venue.trim()) errors.venue = 'Add a venue.';
  const capacity = Number(form.capacity);
  if (!form.capacity || !Number.isInteger(capacity) || capacity < 1) {
    errors.capacity = 'Capacity must be a whole number of at least 1.';
  }
  if (form.eventType === 'paid' && !(Number(form.price) > 0)) {
    errors.price = 'Paid events need a price above 0.';
  }
  if (form.registrationType === 'team' && !(Number(form.teamSize) >= 2)) {
    errors.teamSize = 'Team events need a team size of at least 2.';
  }
  return errors;
}

// Converts the form into the request body. Used by both create and edit.
// An empty deadline is sent as null, which clears it when editing.
export function buildEventBody(form) {
  const body = {
    title: form.title.trim(),
    description: form.description.trim(),
    category: form.category,
    eventType: form.eventType,
    startDate: new Date(form.startAt).toISOString(),
    endDate: new Date(form.endAt).toISOString(),
    venue: form.venue.trim(),
    capacity: Number(form.capacity),
    registrationType: form.registrationType,
    registrationDeadline: form.registrationDeadline
      ? new Date(form.registrationDeadline).toISOString()
      : null,
  };
  if (form.eventType === 'paid') body.price = Number(form.price);
  if (form.registrationType === 'team') body.teamSize = Number(form.teamSize);
  return body;
}

function Field({ label, error, children }) {
  return (
    <label className="org-field">
      <span className="org-label">{label}</span>
      {children}
      {error && <span className="org-error">{error}</span>}
    </label>
  );
}

// The inputs only. Each page supplies its own buttons and submit logic.
export function EventFormFields({ form, errors, onChange }) {
  const isPaid = form.eventType === 'paid';
  const isTeam = form.registrationType === 'team';

  return (
    <div className="org-grid">
      <Field label="Event title" error={errors.title}>
        <input className="org-input" name="title" value={form.title} onChange={onChange} maxLength={150} />
      </Field>

      <Field label="Category" error={errors.category}>
        <select className="org-input" name="category" value={form.category} onChange={onChange}>
          <option value="">Choose a category</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </Field>

      <Field label="Description" error={errors.description}>
        <textarea
          className="org-input org-textarea"
          name="description"
          value={form.description}
          onChange={onChange}
          rows={5}
        />
      </Field>

      <fieldset className="org-field org-fieldset">
        <legend className="org-label">Entry</legend>
        <div className="org-radios">
          <label className="org-radio">
            <input type="radio" name="eventType" value="free" checked={form.eventType === 'free'} onChange={onChange} />
            Free
          </label>
          <label className="org-radio">
            <input type="radio" name="eventType" value="paid" checked={form.eventType === 'paid'} onChange={onChange} />
            Paid
          </label>
        </div>
      </fieldset>

      {isPaid && (
        <Field label="Price (Rs.)" error={errors.price}>
          <input className="org-input" name="price" type="number" min="1" step="1" value={form.price} onChange={onChange} />
        </Field>
      )}

      <Field label="Start" error={errors.startAt}>
        <input className="org-input" name="startAt" type="datetime-local" value={form.startAt} onChange={onChange} />
      </Field>

      <Field label="End" error={errors.endAt}>
        <input className="org-input" name="endAt" type="datetime-local" value={form.endAt} onChange={onChange} />
      </Field>

      <Field label="Registration deadline (optional)" error={errors.registrationDeadline}>
        <input
          className="org-input"
          name="registrationDeadline"
          type="datetime-local"
          value={form.registrationDeadline}
          onChange={onChange}
        />
      </Field>

      <Field label="Venue" error={errors.venue}>
        <input className="org-input" name="venue" value={form.venue} onChange={onChange} />
      </Field>

      <Field label="Capacity" error={errors.capacity}>
        <input className="org-input" name="capacity" type="number" min="1" step="1" value={form.capacity} onChange={onChange} />
      </Field>

      <fieldset className="org-field org-fieldset">
        <legend className="org-label">Registration</legend>
        <div className="org-radios">
          <label className="org-radio">
            <input
              type="radio"
              name="registrationType"
              value="individual"
              checked={form.registrationType === 'individual'}
              onChange={onChange}
            />
            Individual
          </label>
          <label className="org-radio">
            <input
              type="radio"
              name="registrationType"
              value="team"
              checked={form.registrationType === 'team'}
              onChange={onChange}
            />
            Team
          </label>
        </div>
      </fieldset>

      {isTeam && (
        <Field label="Team size" error={errors.teamSize}>
          <input className="org-input" name="teamSize" type="number" min="2" step="1" value={form.teamSize} onChange={onChange} />
        </Field>
      )}
    </div>
  );
}