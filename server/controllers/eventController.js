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

// A MongoDB id is exactly 24 hexadecimal characters
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

// --- Small helper functions ---

// True only for a non-empty piece of text
const isFilledText = (value) => typeof value === 'string' && value.trim() !== '';

// Turns "50" or 50 into a number. Anything else becomes NaN.
const toNumber = (value) => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return NaN;
};

// Turns a date string like "2027-01-20T10:00:00Z" into a Date, or null if invalid
const toDate = (value) => {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

// Sends a 400 response with one message
const fail = (res, message) =>
  res.status(400).json({ success: false, message });

// @desc    Create an event proposal (saved as a draft)
// @route   POST /api/events
// @access  Private (organizer only)
const createEvent = async (req, res) => {
  try {
    // 1. Read ONLY the fields we allow. organizer, status and any approval or
    //    director fields in the request body are never read.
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
    } = req.body;

    // 2. Required text fields
    if (
      !isFilledText(title) ||
      !isFilledText(description) ||
      !isFilledText(venue) ||
      !isFilledText(category)
    ) {
      return fail(res, 'Title, description, category and venue are required text fields');
    }

    if (title.trim().length > 150) {
      return fail(res, 'Title cannot be longer than 150 characters');
    }

    if (description.trim().length > 5000) {
      return fail(res, 'Description cannot be longer than 5000 characters');
    }

    // 3. Category, event type and registration type must be allowed values
    const cleanCategory = category.trim().toLowerCase();
    if (!CATEGORIES.includes(cleanCategory)) {
      return fail(res, `Category must be one of: ${CATEGORIES.join(', ')}`);
    }

    let cleanEventType = 'free';
    if (eventType !== undefined) {
      if (typeof eventType !== 'string' || !EVENT_TYPES.includes(eventType.trim().toLowerCase())) {
        return fail(res, 'Event type must be free or paid');
      }
      cleanEventType = eventType.trim().toLowerCase();
    }

    let cleanRegistrationType = 'individual';
    if (registrationType !== undefined) {
      if (
        typeof registrationType !== 'string' ||
        !REGISTRATION_TYPES.includes(registrationType.trim().toLowerCase())
      ) {
        return fail(res, 'Registration type must be individual or team');
      }
      cleanRegistrationType = registrationType.trim().toLowerCase();
    }

    // 4. Dates
    if (startDate === undefined || endDate === undefined) {
      return fail(res, 'Start date and end date are required');
    }

    const start = toDate(startDate);
    const end = toDate(endDate);

    if (!start || !end) {
      return fail(res, 'Start date and end date must be valid dates');
    }

    if (start <= new Date()) {
      return fail(res, 'Start date must be in the future');
    }

    if (end <= start) {
      return fail(res, 'End date must be after the start date');
    }

    let deadline;
    if (registrationDeadline !== undefined && registrationDeadline !== null && registrationDeadline !== '') {
      deadline = toDate(registrationDeadline);

      if (!deadline) {
        return fail(res, 'Registration deadline must be a valid date');
      }

      if (deadline > start) {
        return fail(res, 'Registration deadline cannot be after the start date');
      }
    }

    // 5. Capacity: a whole number of at least 1
    const cleanCapacity = toNumber(capacity);
    if (!Number.isInteger(cleanCapacity) || cleanCapacity < 1) {
      return fail(res, 'Capacity must be a whole number of at least 1');
    }

    // 6. Price rules
    let cleanPrice = 0;
    if (price !== undefined && price !== null && price !== '') {
      cleanPrice = toNumber(price);

      if (!Number.isFinite(cleanPrice) || cleanPrice < 0) {
        return fail(res, 'Price must be a number that is 0 or more');
      }
    }

    if (cleanEventType === 'paid' && cleanPrice <= 0) {
      return fail(res, 'Paid events must have a price greater than 0');
    }

    if (cleanEventType === 'free' && cleanPrice > 0) {
      return fail(res, 'Free events cannot have a price. Set the event type to paid instead');
    }

    // 7. Team size (only used for team events)
    let cleanTeamSize;
    if (cleanRegistrationType === 'team') {
      cleanTeamSize = toNumber(teamSize);

      if (!Number.isInteger(cleanTeamSize) || cleanTeamSize < 2) {
        return fail(res, 'Team events need a team size of at least 2');
      }
    }

    // 8. Build the proposal. organizer and status are set here by the server.
    const eventData = {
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
      organizer: req.user.id,
      status: 'draft',
    };

    if (deadline) eventData.registrationDeadline = deadline;
    if (cleanTeamSize) eventData.teamSize = cleanTeamSize;

    const event = await Event.create(eventData);

    return res.status(201).json({
      success: true,
      message: 'Event proposal created as a draft',
      event,
    });
  } catch (error) {
    // A rule in models/Event.js failed
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', '),
      });
    }

    console.error('Create event error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

// @desc    Submit a draft (or rejected) proposal for director approval
// @route   POST /api/events/:id/submit
// @access  Private (organizer who owns the event)
const submitEvent = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Is this even a valid MongoDB id?
    if (!OBJECT_ID_PATTERN.test(id)) {
      return fail(res, 'Invalid event id');
    }

    // 2. Find the event
    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found',
      });
    }

    // 3. Only the organizer who created it may submit it
    if (String(event.organizer) !== String(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only submit your own events',
      });
    }

    // 4. Only drafts and rejected proposals can be (re)submitted
    if (event.status !== 'draft' && event.status !== 'rejected') {
      return res.status(409).json({
        success: false,
        message: `Only draft or rejected events can be submitted. This event is "${event.status}"`,
      });
    }

    // 5. A draft can sit for weeks, so make sure the event hasn't already started
    if (event.startDate <= new Date()) {
      return fail(res, 'The start date has already passed. Please create a new proposal with a future date');
    }

    // 6. Change the status. The conditions are part of the update itself, so if
    //    two requests arrive together only one can succeed.
    //    $unset removes any earlier rejection information.
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: event._id,
        organizer: req.user.id,
        status: { $in: ['draft', 'rejected'] },
      },
      {
        $set: { status: 'pending_approval', submittedAt: new Date() },
        $unset: { rejectionReason: '', reviewedBy: '', reviewedAt: '' },
      },
      { new: true }
    );

    if (!updatedEvent) {
      return res.status(409).json({
        success: false,
        message: 'This event was already submitted or changed. Please refresh and try again',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Event submitted for director approval',
      event: updatedEvent,
    });
  } catch (error) {
    console.error('Submit event error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

module.exports = { createEvent, submitEvent };