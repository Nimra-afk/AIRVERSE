// Organizer event management: list my events, and edit my draft or rejected events.
// Create and submit stay in eventController.js, which is unchanged.
const Event = require('../models/Event');

// These lists match the enums in models/Event.js
const CATEGORIES = [
  'technology',
  'sports',
  'e-gaming',
  'cultural',
  'music',
  'workshop',
  'seminar',
  'other',
];
const EVENT_TYPES = ['free', 'paid'];
const REGISTRATION_TYPES = ['individual', 'team'];

// Only these fields can be changed with PATCH. Anything else is rejected.
// Status, organizer, review fields and rejection reasons can never be set this way.
const EDITABLE_FIELDS = [
  'title',
  'description',
  'category',
  'eventType',
  'price',
  'startDate',
  'endDate',
  'venue',
  'capacity',
  'registrationDeadline',
  'registrationType',
  'teamSize',
];

// Owners can edit only while the event is a draft or was rejected
const EDITABLE_STATUSES = ['draft', 'rejected'];

// A MongoDB id is exactly 24 hexadecimal characters
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

// Sends a 400 response with one message
const fail = (res, message) => res.status(400).json({ success: false, message });

const isFilledText = (value) => typeof value === 'string' && value.trim() !== '';

// Turns "50" or 50 into a number. Anything else becomes NaN.
const toNumber = (value) => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return NaN;
};

// Accepts a Date (from the database) or a date string/number (from the request).
// Returns null if the value is not a valid date.
const toDate = (value) => {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

// Same rules as createEvent. Returns { error } or { data }.
const validateEventInput = (input, now) => {
  const {
    title,
    description,
    category,
    eventType,
    price,
    startDate,
    endDate,
    venue,
    capacity,
    registrationDeadline,
    registrationType,
    teamSize,
  } = input;

  if (
    !isFilledText(title) ||
    !isFilledText(description) ||
    !isFilledText(venue) ||
    !isFilledText(category)
  ) {
    return { error: 'Title, description, category and venue are required text fields' };
  }
  if (title.trim().length > 150) {
    return { error: 'Title cannot be longer than 150 characters' };
  }
  if (description.trim().length > 5000) {
    return { error: 'Description cannot be longer than 5000 characters' };
  }

  const cleanCategory = category.trim().toLowerCase();
  if (!CATEGORIES.includes(cleanCategory)) {
    return { error: `Category must be one of: ${CATEGORIES.join(', ')}` };
  }

  const cleanEventType = typeof eventType === 'string' ? eventType.trim().toLowerCase() : '';
  if (!EVENT_TYPES.includes(cleanEventType)) {
    return { error: 'Event type must be free or paid' };
  }

  const cleanRegistrationType =
    typeof registrationType === 'string' ? registrationType.trim().toLowerCase() : '';
  if (!REGISTRATION_TYPES.includes(cleanRegistrationType)) {
    return { error: 'Registration type must be individual or team' };
  }

  const start = toDate(startDate);
  const end = toDate(endDate);
  if (!start || !end) {
    return { error: 'Start date and end date must be valid dates' };
  }
  if (start <= now) {
    return { error: 'Start date must be in the future' };
  }
  if (end <= start) {
    return { error: 'End date must be after the start date' };
  }

  let deadline = null;
  if (registrationDeadline !== undefined && registrationDeadline !== null && registrationDeadline !== '') {
    deadline = toDate(registrationDeadline);
    if (!deadline) {
      return { error: 'Registration deadline must be a valid date' };
    }
    if (deadline > start) {
      return { error: 'Registration deadline cannot be after the start date' };
    }
  }

  const cleanCapacity = toNumber(capacity);
  if (!Number.isInteger(cleanCapacity) || cleanCapacity < 1) {
    return { error: 'Capacity must be a whole number of at least 1' };
  }

  const cleanPrice =
    price === undefined || price === null || price === '' ? 0 : toNumber(price);
  if (!Number.isFinite(cleanPrice) || cleanPrice < 0) {
    return { error: 'Price must be a number that is 0 or more' };
  }
  if (cleanEventType === 'paid' && cleanPrice <= 0) {
    return { error: 'Paid events must have a price greater than 0' };
  }
  if (cleanEventType === 'free' && cleanPrice > 0) {
    return { error: 'Free events cannot have a price. Set the event type to paid instead' };
  }

  let cleanTeamSize = null;
  if (cleanRegistrationType === 'team') {
    cleanTeamSize = toNumber(teamSize);
    if (!Number.isInteger(cleanTeamSize) || cleanTeamSize < 2) {
      return { error: 'Team events need a team size of at least 2' };
    }
  }

  return {
    data: {
      title: title.trim(),
      description: description.trim(),
      category: cleanCategory,
      eventType: cleanEventType,
      price: cleanPrice,
      startDate: start,
      endDate: end,
      venue: venue.trim(),
      capacity: cleanCapacity,
      registrationType: cleanRegistrationType,
      registrationDeadline: deadline,
      teamSize: cleanTeamSize,
    },
  };
};

// @desc List the logged-in organizer's own events (every status)
// @route GET /api/events/mine
// @access Private (organizer only)
const getMyEvents = async (req, res) => {
  try {
    // Filtered by the logged-in organizer, so nobody else's events can appear
    const events = await Event.find({ organizer: req.user.id })
      .select('-__v -reviewedBy')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error('Get my events error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

// @desc Edit one of my events (only while it is a draft or rejected)
// @route PATCH /api/events/:id
// @access Private (organizer who owns the event)
const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    if (!OBJECT_ID_PATTERN.test(id)) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const body = req.body || {};

    // Strict whitelist: unknown fields are refused, not silently ignored
    const unknownFields = Object.keys(body).filter((key) => !EDITABLE_FIELDS.includes(key));
    if (unknownFields.length > 0) {
      return fail(res, `These fields cannot be edited: ${unknownFields.join(', ')}`);
    }

    // Ownership check built into the query. Other organizers get the same 404
    // as a missing event, so event ids can't be probed.
    const event = await Event.findOne({ _id: id, organizer: req.user.id });
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    if (!EDITABLE_STATUSES.includes(event.status)) {
      return res.status(409).json({
        success: false,
        message: `Only draft or rejected events can be edited. This event is "${event.status}"`,
      });
    }

    // Fields not sent keep their current values
    const merged = {
      title: event.title,
      description: event.description,
      category: event.category,
      eventType: event.eventType,
      price: event.price,
      startDate: event.startDate,
      endDate: event.endDate,
      venue: event.venue,
      capacity: event.capacity,
      registrationDeadline: event.registrationDeadline,
      registrationType: event.registrationType,
      teamSize: event.teamSize,
      ...body,
    };

    // Switching to a free event means price 0, unless the request sets one
    if (body.eventType === 'free' && body.price === undefined) {
      merged.price = 0;
    }

    const result = validateEventInput(merged, new Date());
    if (result.error) {
      return fail(res, result.error);
    }

    const data = result.data;
    const update = {
      $set: {
        title: data.title,
        description: data.description,
        category: data.category,
        eventType: data.eventType,
        price: data.price,
        startDate: data.startDate,
        endDate: data.endDate,
        venue: data.venue,
        capacity: data.capacity,
        registrationType: data.registrationType,
      },
    };
    const unset = {};

    if (data.registrationDeadline) {
      update.$set.registrationDeadline = data.registrationDeadline;
    } else {
      unset.registrationDeadline = '';
    }

    if (data.teamSize) {
      update.$set.teamSize = data.teamSize;
    } else {
      unset.teamSize = '';
    }

    if (Object.keys(unset).length > 0) {
      update.$unset = unset;
    }

    // The status is checked again inside the write, so a submit or review that
    // happens at the same moment can't be overwritten.
    // The values were validated above, so the schema validators are not re-run here.
    const saved = await Event.updateOne(
      { _id: event._id, organizer: req.user.id, status: { $in: EDITABLE_STATUSES } },
      update,
      { runValidators: false }
    );

    if (saved.matchedCount === 0) {
      return res.status(409).json({
        success: false,
        message: 'This event changed while you were editing. Refresh and try again',
      });
    }

    const updated = await Event.findById(event._id).select('-__v -reviewedBy');

    return res.status(200).json({
      success: true,
      message: 'Event updated',
      event: updated,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    console.error('Update event error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

module.exports = {
  getMyEvents,
  updateEvent,
};