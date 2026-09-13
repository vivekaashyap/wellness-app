// controllers/dashboardController.js
// Aggregates everything the dashboard screen needs into a single response:
// active challenges with progress, points, leaderboard position, recent activity.

const User = require('../models/User');
const Activity = require('../models/Activity');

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

    // Compute this user's leaderboard rank without a separate round-trip:
    // pull every user's points, sort, and find this user's position.
    const allUsers = await User.find({}).select('totalPoints').lean();
    const sortedPoints = allUsers.map((u) => u.totalPoints).sort((a, b) => b - a);
    const leaderboardPosition = sortedPoints.indexOf(user.totalPoints) + 1;

    const recentActivity = await Activity.find({ user: user._id })
      .populate('challenge', 'title category')
      .sort({ date: -1 })
      .limit(5);

    return res.status(200).json({
      success: true,
      data: {
        name: user.name,
        totalPoints: user.totalPoints,
        leaderboardPosition,
        activeChallenges,
        completedChallengesCount: activeChallenges.filter((c) => c.completed).length,
        recentActivity,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboard };
