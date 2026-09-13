// controllers/leaderboardController.js
// Ranks all users by total points and reports each user's completed challenge count.

const User = require('../models/User');

// @desc    Get the global leaderboard
// @route   GET /api/leaderboard
// @access  Private
const getLeaderboard = async (req, res, next) => {
  try {
    const users = await User.find({}).select('name totalPoints joinedChallenges').lean();

    const leaderboard = users
      .map((user) => ({
        userId: user._id,
        name: user.name,
        totalPoints: user.totalPoints,
        completedChallenges: (user.joinedChallenges || []).filter((jc) => jc.completed).length,
      }))
      // Highest points first; tie-break by more completed challenges
      .sort((a, b) => b.totalPoints - a.totalPoints || b.completedChallenges - a.completedChallenges)
      .map((entry, index) => ({ rank: index + 1, ...entry }));

    // Let the frontend easily highlight "you" in the list
    const currentUserRank = leaderboard.find((e) => e.userId.toString() === req.user._id.toString());

    return res.status(200).json({
      success: true,
      data: leaderboard,
      currentUserRank: currentUserRank ? currentUserRank.rank : null,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getLeaderboard };
