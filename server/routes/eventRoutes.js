const express = require('express');
const { createEvent, submitEvent } = require('../controllers/eventController');
const { protect } = require('../middleware/authMiddleware');
const { restrictTo } = require('../middleware/roleMiddleware');

const router = express.Router();

// Only logged-in organizers can create event proposals.
// Order matters: protect (log in) -> restrictTo (role) -> controller.
router.post('/', protect, restrictTo('organizer'), createEvent);

// Submit one of your own proposals for director approval
router.post('/:id/submit', protect, restrictTo('organizer'), submitEvent);

module.exports = router;