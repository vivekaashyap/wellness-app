// controllers/activityController.js

// Handles daily activity submission (with anti-cheat checks), progress
// updates, point awarding, and activity history retrieval.

const Activity = require('../models/Activity');
const User = require('../models/User');
const Challenge = require('../models/Challenge');
const { detectSuspiciousActivity } = require('../utils/antiCheat');

// @desc    Submit a daily activity entry toward a joined challenge
// @route   POST /api/activity
// @access  Private
const submitActivity = async (req, res, next) => {
  try {
    const { challenge: challengeId, value, date } = req.body;

    const challenge = await Challenge.findById(challengeId);

    if (!challenge) {
      return res.status(404).json({ success: false, message: 'Challenge not found' });
    }

    const user = await User.findById(req.user._id);

    const joinedEntry = user.joinedChallenges.find(
      (jc) => jc.challenge.toString() === challengeId
    );

    if (!joinedEntry) {
      return res.status(400).json({ success: false, message: 'Join this challenge before submitting activity' });
    }

    // Run anti-cheat checks BEFORE trusting the value for progress/points.
    // The challenge category selects the per-category hard cap.
    const { suspicious, reasons } = await detectSuspiciousActivity({
      userId: user._id,
      challengeId,
      category: challenge.category,
      value,
      date,
    });

    // Persist the activity log regardless of outcome, but tag it if suspicious.
    // This keeps a full audit trail instead of silently rejecting data.
    const activity = await Activity.create({
      user: user._id,
      challenge: challengeId,
      value,
      date: date || Date.now(),
      suspiciousFlag: suspicious,
      suspiciousReasons: reasons,
    });

    let pointsAwarded = 0;

    let justCompleted = false;

    // Suspicious entries are recorded for review but do NOT count toward
    // progress or points - this prevents cheaters from gaining an advantage
    // while the flagged entry is still visible in their history.
    if (!suspicious && !joinedEntry.completed) {
      joinedEntry.progressValue += value;

      if (joinedEntry.progressValue >= challenge.targetValue) {
        joinedEntry.progressValue = challenge.targetValue; // cap at 100%
        joinedEntry.completed = true;
        justCompleted = true;
        pointsAwarded = challenge.pointsReward;
        user.totalPoints += pointsAwarded;
      }

      await user.save();
    }

    return res.status(201).json({
      success: true,
      data: {
        activity,
        suspicious,
        reasons,
        progressValue: joinedEntry.progressValue,
        targetValue: challenge.targetValue,
        progressPercent: Math.min(100, Math.round((joinedEntry.progressValue / challenge.targetValue) * 100)),
        justCompleted,
        pointsAwarded,
      },
      message: suspicious
        ? 'Suspicious Activity Detected'
        : justCompleted
        ? `Challenge completed! ${pointsAwarded} points awarded`
        : 'Activity logged successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get the logged-in user's activity history, optionally filtered by date range
// @route   GET /api/activity/history?from=YYYY-MM-DD&to=YYYY-MM-DD&challenge=<id>&page=1&limit=50
// @access  Private
const getActivityHistory = async (req, res, next) => {
  try {
    const { from, to, challenge } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const skip = (page - 1) * limit;

    const filter = { user: req.user._id };

    if (challenge) filter.challenge = challenge;

    if (from || to) {
      filter.date = {};

      if (from) filter.date.$gte = new Date(from);

      if (to) {
        // Include the entire "to" day by pushing to end-of-day
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        filter.date.$lte = toDate;
      }
    }

    const total = await Activity.countDocuments(filter);
    const activities = await Activity.find(filter)
      .populate('challenge', 'title category unit')
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({ success: true, data: activities, total, page, limit });
  } catch (error) {
    next(error);
  }
};

module.exports = { submitActivity, getActivityHistory };
