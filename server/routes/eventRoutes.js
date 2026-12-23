const express = require('express');
const {
  createEvent,
  submitEvent,
  getPendingEvents,
  approveEvent,
  rejectEvent,
  getEventById,
} = require('../controllers/eventController');
const { listPublicEvents } = require('../controllers/publicEventListController');
const { getMyEvents, updateEvent } = require('../controllers/organizerEventController');
const { protect } = require('../middleware/authMiddleware');
const { restrictTo } = require('../middleware/roleMiddleware');

const router = express.Router();

// --- Public routes (no login needed) ---
router.get('/', listPublicEvents);

// --- Director (admin) route ---
// '/pending' and '/mine' MUST stay above '/:id'. Express checks routes in order,
// so if '/:id' came first it would treat the words "pending" or "mine" as an event id.
router.get('/pending', protect, restrictTo('admin'), getPendingEvents);

// --- Organizer list (must also stay above '/:id') ---
router.get('/mine', protect, restrictTo('organizer'), getMyEvents);

// --- Public route: one approved event ---
router.get('/:id', getEventById);

// --- Organizer routes ---
router.post('/', protect, restrictTo('organizer'), createEvent);
router.patch('/:id', protect, restrictTo('organizer'), updateEvent);
router.post('/:id/submit', protect, restrictTo('organizer'), submitEvent);

// --- Director (admin) routes ---
router.patch('/:id/approve', protect, restrictTo('admin'), approveEvent);
router.patch('/:id/reject', protect, restrictTo('admin'), rejectEvent);

module.exports = router;