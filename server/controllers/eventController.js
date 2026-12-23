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

// Public lists never show review details or internal fields
const PUBLIC_EVENT_HIDDEN_FIELDS =
  '-rejectionReason -reviewedBy -reviewedAt -submittedAt -__v';

// Pagination limits for the public event list
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;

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

// Escapes characters like . * + ( ) so a search word is treated as plain text,
// not as a regular expression
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

// @desc    List all proposals waiting for director approval
// @route   GET /api/events/pending
// @access  Private (admin only)
const getPendingEvents = async (req, res) => {
  try {
    const events = await Event.find({ status: 'pending_approval' })
      .populate('organizer', 'name email') // only name and email, nothing else
      .sort({ submittedAt: 1 }); // oldest submission first

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error('Get pending events error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

// @desc    Approve a pending proposal
// @route   PATCH /api/events/:id/approve
// @access  Private (admin only)
const approveEvent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!OBJECT_ID_PATTERN.test(id)) {
      return fail(res, 'Invalid event id');
    }

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found',
      });
    }

    // Nobody can review their own proposal (e.g. an organizer later made admin)
    if (String(event.organizer) === String(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'You cannot review your own event',
      });
    }

    if (event.status !== 'pending_approval') {
      return res.status(409).json({
        success: false,
        message: `Only pending events can be approved. This event is "${event.status}"`,
      });
    }

    // The status condition is part of the update, so if two admins click at the
    // same moment, only one update succeeds.
    const updatedEvent = await Event.findOneAndUpdate(
      { _id: event._id, status: 'pending_approval' },
      {
        $set: {
          status: 'approved',
          reviewedBy: req.user.id,
          reviewedAt: new Date(),
        },
        $unset: { rejectionReason: '' },
      },
      { new: true }
    ).populate('organizer', 'name email');

    if (!updatedEvent) {
      return res.status(409).json({
        success: false,
        message: 'This event was already reviewed. Please refresh and try again',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Event approved',
      event: updatedEvent,
    });
  } catch (error) {
    console.error('Approve event error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

// @desc    Reject a pending proposal with a reason
// @route   PATCH /api/events/:id/reject
// @access  Private (admin only)
const rejectEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const { rejectionReason } = req.body; // the ONLY field read from the body

    if (!OBJECT_ID_PATTERN.test(id)) {
      return fail(res, 'Invalid event id');
    }

    if (!isFilledText(rejectionReason)) {
      return fail(res, 'A rejection reason is required');
    }

    const cleanReason = rejectionReason.trim();

    if (cleanReason.length > 1000) {
      return fail(res, 'Rejection reason cannot be longer than 1000 characters');
    }

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found',
      });
    }

    if (String(event.organizer) === String(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'You cannot review your own event',
      });
    }

    if (event.status !== 'pending_approval') {
      return res.status(409).json({
        success: false,
        message: `Only pending events can be rejected. This event is "${event.status}"`,
      });
    }

    const updatedEvent = await Event.findOneAndUpdate(
      { _id: event._id, status: 'pending_approval' },
      {
        $set: {
          status: 'rejected',
          rejectionReason: cleanReason,
          reviewedBy: req.user.id,
          reviewedAt: new Date(),
        },
      },
      { new: true }
    ).populate('organizer', 'name email');

    if (!updatedEvent) {
      return res.status(409).json({
        success: false,
        message: 'This event was already reviewed. Please refresh and try again',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Event rejected',
      event: updatedEvent,
    });
  } catch (error) {
    console.error('Reject event error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

// @desc    List approved events (with optional filters and pagination)
// @route   GET /api/events
// @access  Public
//
// Optional query parameters:
//   category=technology   only this category
//   search=hack           title contains this text (not case-sensitive)
//   upcoming=true         only events that have not started yet
//   page=2                page number (default 1)
//   limit=10              events per page (default 10, maximum 50)
const getEvents = async (req, res) => {
  try {
    const { category, search, upcoming, page, limit } = req.query;

    // 1. The status filter is fixed here. It can never come from the client,
    //    so draft, pending and rejected events can never appear.
    const filter = { status: 'approved' };

    // 2. Category filter
    if (category !== undefined) {
      if (typeof category !== 'string') {
        return fail(res, 'Category must be a single value');
      }

      const cleanCategory = category.trim().toLowerCase();
      if (!CATEGORIES.includes(cleanCategory)) {
        return fail(res, `Category must be one of: ${CATEGORIES.join(', ')}`);
      }

      filter.category = cleanCategory;
    }

    // 3. Title search. The text is escaped so it is matched literally.
    if (search !== undefined) {
      if (typeof search !== 'string') {
        return fail(res, 'Search must be a single piece of text');
      }

      const cleanSearch = search.trim();
      if (cleanSearch.length > 100) {
        return fail(res, 'Search text cannot be longer than 100 characters');
      }

      if (cleanSearch) {
        filter.title = { $regex: escapeRegex(cleanSearch), $options: 'i' };
      }
    }

    // 4. Upcoming filter
    if (upcoming !== undefined) {
      if (upcoming !== 'true' && upcoming !== 'false') {
        return fail(res, 'Upcoming must be true or false');
      }

      if (upcoming === 'true') {
        filter.startDate = { $gt: new Date() };
      }
    }

    // 5. Pagination
    let pageNumber = 1;
    if (page !== undefined) {
      pageNumber = toNumber(page);
      if (!Number.isInteger(pageNumber) || pageNumber < 1) {
        return fail(res, 'Page must be a whole number of at least 1');
      }
    }

    let pageSize = DEFAULT_PAGE_SIZE;
    if (limit !== undefined) {
      pageSize = toNumber(limit);
      if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
        return fail(res, `Limit must be a whole number from 1 to ${MAX_PAGE_SIZE}`);
      }
    }

    // 6. Run the list query and the count together
    const [events, total] = await Promise.all([
      Event.find(filter)
        .select(PUBLIC_EVENT_HIDDEN_FIELDS)
        .populate('organizer', 'name') // organizer name only, no email
        .sort({ startDate: 1, _id: 1 }) // soonest first; _id keeps the order stable
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),
      Event.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: events.length,
      pagination: {
        page: pageNumber,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
      events,
    });
  } catch (error) {
    console.error('Get events error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

// @desc    Get one approved event
// @route   GET /api/events/:id
// @access  Public
const getEventById = async (req, res) => {
  try {
    const { id } = req.params;

    // The same 404 message for every case, so nobody can tell whether a hidden
    // event exists: bad id, missing event, or an event that isn't approved.
    const notFound = () =>
      res.status(404).json({
        success: false,
        message: 'Event not found',
      });

    if (!OBJECT_ID_PATTERN.test(id)) {
      return notFound();
    }

    // The status is part of the query itself, so a non-approved event is
    // never even loaded.
    const event = await Event.findOne({ _id: id, status: 'approved' })
      .select(PUBLIC_EVENT_HIDDEN_FIELDS)
      .populate('organizer', 'name');

    if (!event) {
      return notFound();
    }

    return res.status(200).json({
      success: true,
      event,
    });
  } catch (error) {
    console.error('Get event error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

module.exports = {
  createEvent,
  submitEvent,
  getPendingEvents,
  approveEvent,
  rejectEvent,
  getEvents,
  getEventById,
};