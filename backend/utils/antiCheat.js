// utils/antiCheat.js

// Rule-based anti-cheat engine that inspects a new activity submission against
// per-category hard limits and the user's own recent history to flag suspicious entries.

const Activity = require('../models/Activity');

// Per-category hard ceiling for a single-day submission. A single cap
// for every category was wrong: 50,000 litres or minutes is impossible,
// while 50,000 steps is the realistic ceiling for walking.
const HARD_MAX_BY_CATEGORY = {
  Walking: 50000,
  Hydration: 10,
  Meditation: 480,
  Exercise: 600,
};
// Fallback for an unknown / missing category: the strictest plausible cap.
const DEFAULT_HARD_MAX = 10;

function hardMaxForCategory(category) {
  return HARD_MAX_BY_CATEGORY[category] ?? DEFAULT_HARD_MAX;
}

// A submission is considered a "spike" if it's more than this multiple
// of the user's recent average for the same challenge.
const SPIKE_MULTIPLIER = 3;

// Two submissions for the same user + challenge within this window (ms)
// are treated as duplicates/rapid re-submission abuse.
const DUPLICATE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Runs all anti-cheat checks for a new activity submission.
 *
 * @param {Object} params
 * @param {String} params.userId
 * @param {String} params.challengeId
 * @param {String} params.category - challenge category (Walking | Hydration | Meditation | Exercise)
 * @param {Number} params.value - the value being submitted right now
 * @param {Date}   params.date  - the date of this submission
 * @returns {Promise<{ suspicious: boolean, reasons: string[] }>}
 */
async function detectSuspiciousActivity({ userId, challengeId, category, value, date }) {
  const reasons = [];
  const hardMax = hardMaxForCategory(category);

  // --- Rule 1: per-category absolute hard cap ---
  if (value > hardMax) {
    reasons.push(`Value ${value} exceeds the maximum plausible daily limit of ${hardMax} for ${category || 'this challenge'}`);
  }

  // Pull the user's recent activity history for this specific challenge,
  // most recent first, to compute an average and check for duplicates.
  const recentActivities = await Activity.find({ user: userId, challenge: challengeId })
    .sort({ date: -1 })
    .limit(10);

  // --- Rule 2: sudden spike vs personal average ---
  // Only meaningful once the user has some history; a brand-new user's first
  // entry has nothing to compare against.
  if (recentActivities.length > 0) {
    const total = recentActivities.reduce((sum, a) => sum + a.value, 0);
    const average = total / recentActivities.length;

    if (average > 0 && value > average * SPIKE_MULTIPLIER) {
      reasons.push(
        `Value ${value} is more than ${SPIKE_MULTIPLIER}x the user's recent average (${average.toFixed(1)}) for this challenge`
      );
    }
  }

  // --- Rule 3: duplicate submission within a short interval ---
  // Uses the server time of the request for the 5-minute check, not the
  // user-supplied date (which could be back-dated to bypass it).
  const hasRecentDuplicate = recentActivities.some((a) => {
    const diff = Math.abs(Date.now() - new Date(a.createdAt || a.date).getTime());
    return diff < DUPLICATE_WINDOW_MS;
  });

  if (hasRecentDuplicate) {
    reasons.push(
      `A submission for this challenge was already made within the last ${DUPLICATE_WINDOW_MS / 60000} minutes`
    );
  }

  // --- Rule 4: one activity per user + challenge per calendar day ---
  // Based on the submitted date's calendar day (YYYY-MM-DD, UTC).
  // This is in addition to Rule 3: a second entry on the same day is
  // flagged even if it arrives more than 5 minutes after the first.
  if (date) {
    const day = new Date(date).toISOString().slice(0, 10);
    const hasSameDayEntry = recentActivities.some(
      (a) => new Date(a.date).toISOString().slice(0, 10) === day
    );
    if (hasSameDayEntry) {
      reasons.push(`An activity for this challenge was already logged on ${day}`);
    }
  }

  return {
    suspicious: reasons.length > 0,
    reasons,
  };
}

module.exports = {
  detectSuspiciousActivity,
  HARD_MAX_BY_CATEGORY,
  HARD_MAX_VALUE: HARD_MAX_BY_CATEGORY.Walking,
  hardMaxForCategory,
  SPIKE_MULTIPLIER,
  DUPLICATE_WINDOW_MS,
};
