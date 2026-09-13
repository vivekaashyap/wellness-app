// config/db.js
// Handles connection to MongoDB using Mongoose.
// If no MongoDB server is available, the app still starts in a degraded mode.

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/wellness_app';
    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.warn('MongoDB not available. Starting app without database connection.');
    console.warn(error.message);
  }
};

module.exports = connectDB;
