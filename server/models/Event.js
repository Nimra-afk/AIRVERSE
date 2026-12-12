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
        values: ['draft', 'pending', 'approved', 'rejected', 'cancelled'],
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
  },
  { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);