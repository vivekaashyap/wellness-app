// controllers/leaderboardController.js

// Ranks all users by total points and reports each user's completed challenge count.

const User = require('../models/User');

// @desc    Get the global leaderboard (paginated)
// @route   GET /api/leaderboard?page=1&limit=20
// @access  Private
const getLeaderboard = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

    const users = await User.find({}).select('name totalPoints joinedChallenges').lean();

    const ranked = users
      .map((user) => ({
        userId: user._id,
        name: user.name,
        totalPoints: user.totalPoints,
        completedChallenges: (user.joinedChallenges || []).filter((jc) => jc.completed).length,
      }))
      // Highest points first; tie-break by more completed challenges
      .sort((a, b) => b.totalPoints - a.totalPoints || b.completedChallenges - a.completedChallenges)
      .map((entry, index) => ({ rank: index + 1, ...entry }));

    const total = ranked.length;
    const data = ranked.slice((page - 1) * limit, page * limit);

    // Let the frontend easily highlight "you" in the list.
    // currentUserRank is the user's rank in the full leaderboard, not just this page.
    const currentUserEntry = ranked.find((e) => e.userId.toString() === req.user._id.toString());

    return res.status(200).json({
      success: true,
      data,
      total,
      page,
      limit,
      currentUserRank: currentUserEntry ? currentUserEntry.rank : null,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getLeaderboard };
