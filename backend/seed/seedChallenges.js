// seed/seedChallenges.js
// Run with `npm run seed` to populate the database with sample challenges.
// Safe to re-run: it clears existing challenges first.

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Challenge = require('../models/Challenge');

const sampleChallenges = [
  {
    title: '10,000 Steps a Day',
    description: 'Walk at least 10,000 steps every day for a month.',
    targetValue: 300000, // 10,000 * 30 days
    category: 'Walking',
    unit: 'steps',
    pointsReward: 500,
  },
  {
    title: 'Hydration Hero',
    description: 'Drink 3 liters of water daily for two weeks.',
    targetValue: 42, // 3L * 14 days
    category: 'Hydration',
    unit: 'liters',
    pointsReward: 300,
  },
  {
    title: 'Mindful Minutes',
    description: 'Meditate for 20 minutes a day for three weeks.',
    targetValue: 420, // 20 min * 21 days
    category: 'Meditation',
    unit: 'minutes',
    pointsReward: 400,
  },
  {
    title: '30-Day Fitness Push',
    description: 'Log 45 minutes of exercise every day for a month.',
    targetValue: 1350, // 45 min * 30 days
    category: 'Exercise',
    unit: 'minutes',
    pointsReward: 600,
  },
  {
    title: 'Weekend Walker',
    description: 'Rack up 20,000 steps across the weekend.',
    targetValue: 20000,
    category: 'Walking',
    unit: 'steps',
    pointsReward: 150,
  },
];

const runSeed = async () => {
  try {
    await connectDB();
    await Challenge.deleteMany({});
    await Challenge.insertMany(sampleChallenges);
    console.log(`Seeded ${sampleChallenges.length} challenges successfully.`);
  } catch (error) {
    console.error('Seeding failed:', error.message);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

runSeed();
