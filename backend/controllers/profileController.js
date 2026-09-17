// controllers/profileController.js
// Lets a logged-in user view and update their own profile (name only -
// email changes and password changes are intentionally out of scope here
// to keep this feature simple and avoid re-verification flows).

const User = require('../models/User');

// @desc    Get the logged-in user's profile
// @route   GET /api/profile
// @access  Private
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    return res.status(200).json({
      success: true,
      data: {
        name: user.name,
        email: user.email,
        totalPoints: user.totalPoints,
        challengesJoined: user.joinedChallenges.length,
        challengesCompleted: user.joinedChallenges.filter((jc) => jc.completed).length,
        memberSince: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update the logged-in user's display name
// @route   PUT /api/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const { name } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Name must be at least 2 characters' });
    }

    const user = await User.findById(req.user._id);
    user.name = name.trim();
    await user.save();

    return res.status(200).json({ success: true, message: 'Profile updated', data: { name: user.name } });
  } catch (error) {
    next(error);
  }
};

module.exports = { getProfile, updateProfile };
