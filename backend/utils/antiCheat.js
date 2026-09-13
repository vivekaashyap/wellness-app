// utils/antiCheat.js
// Rule-based anti-cheat engine that inspects a new activity submission against
// hard limits and the user's own recent history to flag suspicious entries.

const Activity = require('../models/Activity');

// Hard ceiling: no single-day submission should realistically exceed this,
// regardless of category (steps/day is the most common abuse vector).
const HARD_MAX_VALUE = 50000;

// A submission is considered a "spike" if it's more than this multiple
// of the user's recent average for the same challenge.
const SPIKE_MULTIPLIER = 3;

// Two submissions for the same user + challenge within this window (ms)
// are treated as duplicates/rapid re-submission abuse.
const DUPLICATE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Runs all anti-cheat checks for a new activity submission.
 * @param {Object} params
 * @param {String} params.userId
 * @param {String} params.challengeId
 * @param {Number} params.value - the value being submitted right now
 * @param {Date}   params.date  - the date of this submission
 * @returns {Promise<{ suspicious: boolean, reasons: string[] }>}
 */
async function detectSuspiciousActivity({ userId, challengeId, value, date }) {
  const reasons = [];

  // --- Rule 1: absolute hard cap ---
  // e.g. more than 50,000 steps/day is physically implausible for the general population.
  if (value > HARD_MAX_VALUE) {
    reasons.push(`Value ${value} exceeds the maximum plausible daily limit of ${HARD_MAX_VALUE}`);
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
  // Catches bots/scripts hammering the endpoint or a user submitting twice
  // for the same day in quick succession to farm points.
  const submissionTime = date ? new Date(date).getTime() : Date.now();
  const hasRecentDuplicate = recentActivities.some((a) => {
    const diff = Math.abs(submissionTime - new Date(a.date).getTime());
    return diff < DUPLICATE_WINDOW_MS;
  });

  if (hasRecentDuplicate) {
    reasons.push(
      `A submission for this challenge was already made within the last ${DUPLICATE_WINDOW_MS / 60000} minutes`
    );
  }

  return {
    suspicious: reasons.length > 0,
    reasons,
  };
}

module.exports = { detectSuspiciousActivity, HARD_MAX_VALUE, SPIKE_MULTIPLIER, DUPLICATE_WINDOW_MS };
