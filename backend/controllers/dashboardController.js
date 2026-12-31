// controllers/dashboardController.js

// Aggregates everything the dashboard screen needs into a single response:
// active challenges with progress, points, leaderboard position, recent activity,
// plus the current activity streak and earned badges.

const User = require('../models/User');
const Activity = require('../models/Activity');
const { calculateStreak } = require('../utils/streak');
const { getEarnedBadges } = require('../utils/badges');

// @desc    Get the logged-in user's full dashboard summary
// @route   GET /api/dashboard
// @access  Private
const getDashboard = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate('joinedChallenges.challenge');

    // Active challenges = joined and not yet completed
    const activeChallenges = user.joinedChallenges
      .filter((jc) => jc.challenge) // guard against deleted challenges
      .map((jc) => ({
        challengeId: jc.challenge._id,
        title: jc.challenge.title,
        category: jc.challenge.category,
        unit: jc.challenge.unit,
        targetValue: jc.challenge.targetValue,
        progressValue: jc.progressValue,
        progressPercent: Math.min(100, Math.round((jc.progressValue / jc.challenge.targetValue) * 100)),
        completed: jc.completed,
        pointsReward: jc.challenge.pointsReward,
      }));

    const joinedCount = user.joinedChallenges.length;
    const completedChallengesCount = activeChallenges.filter((c) => c.completed).length;

    // Leaderboard rank with ties: 1 + number of users with strictly
    // higher points, so users on the same points share a rank.
    const leaderboardPosition =
      (await User.countDocuments({ totalPoints: { $gt: user.totalPoints } })) + 1;

    const recentActivity = await Activity.find({ user: user._id })
      .populate('challenge', 'title category')
      .sort({ date: -1 })
      .limit(5);

    // Streak + badges: only non-suspicious activities count.
    const countedActivities = await Activity.find({ user: user._id, suspiciousFlag: false })
      .select('date')
      .lean();
    const streak = calculateStreak(countedActivities.map((a) => a.date));
    const badges = getEarnedBadges({
      joinedCount,
      completedCount: completedChallengesCount,
      totalPoints: user.totalPoints,
      streak,
    });

    return res.status(200).json({
      success: true,
      data: {
        name: user.name,
        totalPoints: user.totalPoints,
        leaderboardPosition,
        activeChallenges,
        completedChallengesCount,
        recentActivity,
        streak,
        badges,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboard };
