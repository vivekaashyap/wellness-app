// models/Challenge.js
// Defines a wellness challenge that users can join.

const mongoose = require('mongoose');

const challengeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    // The total value a user must accumulate to complete the challenge
    // e.g. 70000 steps, 21 liters of water, 300 minutes of meditation
    targetValue: {
      type: Number,
      required: [true, 'Target value is required'],
      min: 1,
    },
    category: {
      type: String,
      required: true,
      enum: ['Walking', 'Hydration', 'Meditation', 'Exercise'],
    },
    // Unit is used purely for display purposes on the frontend
    unit: {
      type: String,
      default: 'units',
    },
    pointsReward: {
      type: Number,
      required: [true, 'Points reward is required'],
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Challenge', challengeSchema);
