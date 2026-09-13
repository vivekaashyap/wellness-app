// models/Activity.js
// Logs a single daily activity submission made by a user toward a challenge.

const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    challenge: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Challenge',
      required: true,
    },
    // Raw value submitted for that day (steps, liters, minutes, etc.)
    value: {
      type: Number,
      required: [true, 'Activity value is required'],
      min: 0,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    // Set by the anti-cheat engine at submission time
    suspiciousFlag: {
      type: Boolean,
      default: false,
    },
    // Human-readable reason(s) the entry was flagged, for admin/user visibility
    suspiciousReasons: [
      {
        type: String,
      },
    ],
  },
  { timestamps: true }
);

// Index to speed up "find recent submissions by this user for this challenge" queries
// used heavily by the anti-cheat duplicate/spike checks.
activitySchema.index({ user: 1, challenge: 1, date: -1 });

module.exports = mongoose.model('Activity', activitySchema);
