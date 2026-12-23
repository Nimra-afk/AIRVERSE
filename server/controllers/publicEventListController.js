// Public event list used by the homepage and the /events page.
// Only approved events are returned. Date filters use the event's END time:
//   upcoming=true -> events that have not ended yet (multi-day events stay here until they finish)
//   past=true     -> events whose end time has passed
const Event = require('../models/Event');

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

const PUBLIC_EVENT_HIDDEN_FIELDS = '-rejectionReason -reviewedBy -reviewedAt -submittedAt -__v';

// Pagination limits for the public event list
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;

const fail = (res, message) => res.status(400).json({ success: false, message });

const toNumber = (value) => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return NaN;
};

// Escapes characters that have a special meaning in regular expressions
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc List approved events, with optional search, category, upcoming and past filters
// @route GET /api/events
// @access Public
const listPublicEvents = async (req, res) => {
  try {
    const { category, search, upcoming, past, page, limit } = req.query;
    const now = new Date();

    // The status filter is fixed here, so draft, pending and rejected events never appear
    const filter = { status: 'approved' };
    let sort = { startDate: 1, _id: 1 }; // soonest first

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

    if (upcoming !== undefined && upcoming !== 'true' && upcoming !== 'false') {
      return fail(res, 'Upcoming must be true or false');
    }
    if (past !== undefined && past !== 'true' && past !== 'false') {
      return fail(res, 'Past must be true or false');
    }
    if (upcoming === 'true' && past === 'true') {
      return fail(res, 'Choose either upcoming or past, not both');
    }

    if (upcoming === 'true') {
      filter.endDate = { $gt: now };
    }
    if (past === 'true') {
      filter.endDate = { $lte: now };
      sort = { endDate: -1, _id: -1 }; // most recently ended first
    }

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

    const [events, total] = await Promise.all([
      Event.find(filter)
        .select(PUBLIC_EVENT_HIDDEN_FIELDS)
        .populate('organizer', 'name') // organizer name only, no email
        .sort(sort)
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
    console.error('List public events error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

module.exports = { listPublicEvents };