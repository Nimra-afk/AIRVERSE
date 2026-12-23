const Registration = require('../models/Registration');
const Event = require('../models/Event');
const User = require('../models/User');

// A MongoDB id is exactly 24 hexadecimal characters
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

const REGISTRATION_STATUSES = ['registered', 'cancelled'];

// Which event details to show next to each registration
const EVENT_SUMMARY_FIELDS =
  'title category startDate endDate venue eventType price registrationType status';

// Sends a 400 response with one message
const fail = (res, message) =>
  res.status(400).json({ success: false, message });

// Gives one seat back to an event (used on cancel, and to undo a reservation).
// The "greater than 0" condition makes sure the counter can never go negative.
const releaseSeat = (eventId) =>
  Event.updateOne(
    { _id: eventId, registeredCount: { $gt: 0 } },
    { $inc: { registeredCount: -1 } }
  );

// @desc    Register the logged-in student for an approved event
// @route   POST /api/registrations/:eventId
// @access  Private (verified students only)
const registerForEvent = async (req, res) => {
  try {
    const { eventId } = req.params;

    if (!OBJECT_ID_PATTERN.test(eventId)) {
      return fail(res, 'Invalid event id');
    }

    // 1. Make sure this student's email is verified. (Login already blocks
    //    unverified users, but we check again in case the data changed.)
    const student = await User.findById(req.user.id).select('isVerified');
    if (!student || !student.isVerified) {
      return res.status(403).json({
        success: false,
        message: 'Please verify your email before registering for events',
      });
    }

    // 2. Find the event. Events that aren't approved get the same 404 as missing
    //    ones, so students can't discover hidden events.
    const event = await Event.findById(eventId);
    if (!event || event.status !== 'approved') {
      return res.status(404).json({
        success: false,
        message: 'Event not found',
      });
    }

    // 3. Team events need team member details, which we don't support yet
    if (event.registrationType === 'team') {
      return fail(res, 'Team registration is not available yet');
    }

    // 4. Date checks
    const now = new Date();

    if (event.startDate <= now) {
      return fail(res, 'This event has already started');
    }

    if (event.registrationDeadline && event.registrationDeadline < now) {
      return fail(res, 'The registration deadline for this event has passed');
    }

    // 5. Friendly duplicate check. The unique index in Registration.js is the
    //    real protection; this gives a clear message in the normal case.
    const existing = await Registration.findOne({
      student: req.user.id,
      event: event._id,
      status: 'registered',
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You are already registered for this event',
      });
    }

    // 6. Reserve a seat. This is ONE atomic operation: MongoDB checks that
    //    registeredCount is below capacity and adds 1 in the same step, so two
    //    students can never both take the last seat.
    //    ($ifNull treats events without a registeredCount yet as 0.)
    const reserved = await Event.findOneAndUpdate(
      {
        _id: event._id,
        status: 'approved',
        startDate: { $gt: now },
        $and: [
          {
            $or: [
              { registrationDeadline: { $exists: false } },
              { registrationDeadline: null },
              { registrationDeadline: { $gte: now } },
            ],
          },
          { $expr: { $lt: [{ $ifNull: ['$registeredCount', 0] }, '$capacity'] } },
        ],
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );

    if (!reserved) {
      // Work out why, using fresh data
      const fresh = await Event.findById(event._id);

      if (fresh && fresh.status === 'approved' && (fresh.registeredCount || 0) >= fresh.capacity) {
        return res.status(409).json({
          success: false,
          message: 'This event is full',
        });
      }

      return res.status(409).json({
        success: false,
        message: 'Registration is no longer available for this event',
      });
    }

    // 7. Save the registration. If this fails, give the seat back.
    let registration;
    try {
      registration = await Registration.create({
        student: req.user.id,
        event: event._id,
      });
    } catch (createError) {
      await releaseSeat(event._id);

      // Two identical requests arrived together and the unique index caught one
      if (createError.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'You are already registered for this event',
        });
      }

      throw createError;
    }

    return res.status(201).json({
      success: true,
      message: 'You are registered for this event',
      registration: {
        id: registration._id,
        status: registration.status,
        registeredAt: registration.registeredAt,
        event: {
          id: reserved._id,
          title: reserved.title,
          startDate: reserved.startDate,
          endDate: reserved.endDate,
          venue: reserved.venue,
        },
      },
      seatsLeft: reserved.capacity - reserved.registeredCount,
    });
  } catch (error) {
    console.error('Register for event error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

// @desc    List the logged-in student's own registrations
// @route   GET /api/registrations/my
// @access  Private (students only)
// Optional: ?status=registered or ?status=cancelled
const getMyRegistrations = async (req, res) => {
  try {
    const { status } = req.query;

    // Always filtered by the logged-in student, so nobody else's registrations
    // can ever appear.
    const filter = { student: req.user.id };

    if (status !== undefined) {
      if (typeof status !== 'string' || !REGISTRATION_STATUSES.includes(status)) {
        return fail(res, `Status must be one of: ${REGISTRATION_STATUSES.join(', ')}`);
      }
      filter.status = status;
    }

    const registrations = await Registration.find(filter)
      .select('-__v -student') // the student is always you, no need to repeat it
      .populate('event', EVENT_SUMMARY_FIELDS)
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: registrations.length,
      registrations,
    });
  } catch (error) {
    console.error('Get my registrations error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

// @desc    Cancel one of my registrations
// @route   PATCH /api/registrations/:id/cancel
// @access  Private (the student who owns it)
const cancelRegistration = async (req, res) => {
  try {
    const { id } = req.params;

    if (!OBJECT_ID_PATTERN.test(id)) {
      return fail(res, 'Invalid registration id');
    }

    // Ownership and status are part of the update itself, so it only succeeds
    // for YOUR registration that is still active. Two quick cancel clicks
    // can only succeed once.
    const cancelled = await Registration.findOneAndUpdate(
      { _id: id, student: req.user.id, status: 'registered' },
      { $set: { status: 'cancelled', cancelledAt: new Date() } },
      { new: true }
    );

    if (!cancelled) {
      // Why did it fail? Look only at THIS student's registrations.
      const mine = await Registration.findOne({ _id: id, student: req.user.id });

      // Missing, or belongs to someone else: same answer, so nobody can probe ids
      if (!mine) {
        return res.status(404).json({
          success: false,
          message: 'Registration not found',
        });
      }

      return res.status(409).json({
        success: false,
        message: 'This registration is already cancelled',
      });
    }

    // Free the seat so someone else can take it
    await releaseSeat(cancelled.event);

    return res.status(200).json({
      success: true,
      message: 'Registration cancelled',
      registration: {
        id: cancelled._id,
        event: cancelled.event,
        status: cancelled.status,
        cancelledAt: cancelled.cancelledAt,
      },
    });
  } catch (error) {
    console.error('Cancel registration error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later',
    });
  }
};

module.exports = {
  registerForEvent,
  getMyRegistrations,
  cancelRegistration,
};