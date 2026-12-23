const express = require('express');
const {
  registerForEvent,
  getMyRegistrations,
  cancelRegistration,
} = require('../controllers/registrationController');
const { protect } = require('../middleware/authMiddleware');
const { restrictTo } = require('../middleware/roleMiddleware');

const router = express.Router();

// Every route here needs a logged-in student.
router.get('/my', protect, restrictTo('student'), getMyRegistrations);
router.post('/:eventId', protect, restrictTo('student'), registerForEvent);
router.patch('/:id/cancel', protect, restrictTo('student'), cancelRegistration);

module.exports = router;