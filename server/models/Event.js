const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
    },

    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
    },

    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: [
          'technology',
          'sports',
          'e-gaming',
          'cultural',
          'music',
          'workshop',
          'seminar',
          'other',
        ],
        message: '{VALUE} is not a valid category',
      },
    },

    eventType: {
      type: String,
      enum: {
        values: ['free', 'paid'],
        message: 'Event type must be free or paid',
      },
      default: 'free',
    },

    price: {
      type: Number,
      default: 0,
      min: [0, 'Price cannot be negative'],
      validate: {
        // A paid event must have a price above 0
        validator: function (value) {
          return this.eventType !== 'paid' || value > 0;
        },
        message: 'Paid events must have a price greater than 0',
      },
    },

    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },

    endDate: {
      type: Date,
      required: [true, 'End date is required'],
      validate: {
        // End date cannot be before start date
        validator: function (value) {
          return !this.startDate || value >= this.startDate;
        },
        message: 'End date cannot be before the start date',
      },
    },

    venue: {
      type: String,
      required: [true, 'Venue is required'],
      trim: true,
    },

    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1'],
    },

    registrationDeadline: {
      type: Date,
      validate: {
        // Registration must close on or before the event starts
        validator: function (value) {
          return !value || !this.startDate || value <= this.startDate;
        },
        message: 'Registration deadline must be on or before the start date',
      },
    },

    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Organizer is required'],
    },

    status: {
      type: String,
      enum: {
        // 'pending' was renamed to 'pending_approval'
        values: ['draft', 'pending_approval', 'approved', 'rejected', 'cancelled'],
        message: '{VALUE} is not a valid status',
      },
      default: 'draft',
    },

    registrationType: {
      type: String,
      enum: {
        values: ['individual', 'team'],
        message: 'Registration type must be individual or team',
      },
      default: 'individual',
    },

    teamSize: {
      type: Number,
      min: [1, 'Team size must be at least 1'],
      required: [
        function () {
          return this.registrationType === 'team';
        },
        'Team size is required for team events',
      ],
    },

    // --- Approval workflow fields (set by the server, never by clients) ---
    submittedAt: {
      type: Date, // when the organizer last submitted the proposal
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [1000, 'Rejection reason cannot be longer than 1000 characters'],
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId, // the director who approved or rejected
      ref: 'User',
    },
    reviewedAt: {
      type: Date,
    },

    // --- Registration counter (changed only by the registration code) ---
    // Number of ACTIVE registrations. Goes up when a student registers and
    // down when they cancel. Never set from a request body.
    registeredCount: {
      type: Number,
      default: 0,
      min: [0, 'Registered count cannot be negative'],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);