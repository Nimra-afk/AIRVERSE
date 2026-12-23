const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student is required'],
    },

    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event is required'],
    },

    status: {
      type: String,
      enum: {
        values: ['registered', 'cancelled'],
        message: '{VALUE} is not a valid registration status',
      },
      default: 'registered',
    },

    registeredAt: {
      type: Date,
      default: Date.now,
    },

    cancelledAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

// One ACTIVE registration per student per event.
// The rule only applies while status is "registered", so a student can cancel
// and register again later, and the cancelled records stay as history.
registrationSchema.index(
  { student: 1, event: 1 },
  { unique: true, partialFilterExpression: { status: 'registered' } }
);

// Makes "my registrations" lookups fast
registrationSchema.index({ student: 1, createdAt: -1 });

module.exports = mongoose.model('Registration', registrationSchema);