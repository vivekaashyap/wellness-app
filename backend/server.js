// server.js

// Entry point: sets up Express, connects to MongoDB, mounts routes, and
// serves the vanilla JS frontend as static files.
//
// Vercel-ready: this file exports the Express app and only calls
// app.listen() when run directly (`node server.js`). When imported by
// api/index.js on Vercel (serverless), no long-running server is started.

require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// Fail fast if the JWT secret is missing: auth would otherwise fail
// at runtime (signing / verifying with an undefined secret).
if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET is not set. Copy backend/.env.example to .env and set a long random JWT_SECRET.');
  process.exit(1);
}

// Route imports
const authRoutes = require('./routes/authRoutes');
const challengeRoutes = require('./routes/challengeRoutes');
const activityRoutes = require('./routes/activityRoutes');
const leaderboardRoutes = require('./routes/leaderboardRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const profileRoutes = require('./routes/profileRoutes');

// Connect to MongoDB before starting the server
connectDB();

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json()); // parse JSON request bodies
app.use(express.urlencoded({ extended: true }));

// Rate limiting: 100 requests / 15 min for auth, 300 / 15 min generally.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many auth requests, please try again later' },
});
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later' },
});
app.use('/api/', generalLimiter);
app.use('/api/auth', authLimiter);

// --- API routes ---
app.use('/api/auth', authRoutes);
app.use('/api/challenges', challengeRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/profile', profileRoutes);

// Simple health check
app.get('/api/health', (req, res) => res.json({ success: true, message: 'API is running' }));

// --- Serve the frontend (static vanilla HTML/CSS/JS) ---
const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));

// Any non-API GET request falls back to index.html (simple multi-page app,
// this just ensures direct navigation to a page still works)
app.get('*', (req, res, next) => {
  if (req.originalUrl.startsWith('/api')) return next();
  res.sendFile(path.join(frontendPath, 'index.html'), (err) => {
    if (err) next();
  });
});

// 404 + error handlers must be registered last
app.use(notFound);
app.use(errorHandler);

module.exports = app;

// Only start a long-running server when run directly, e.g. `npm start`
// (node server.js). When imported by api/index.js on Vercel, the
// serverless function handles requests and app.listen() must NOT run.
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}
