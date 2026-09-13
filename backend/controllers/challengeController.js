// controllers/challengeController.js
// Handles listing challenges and joining/leaving them.

const Challenge = require('../models/Challenge');
const User = require('../models/User');

// @desc    Get all active challenges (with the current user's join status)
// @route   GET /api/challenges
// @access  Private
const getChallenges = async (req, res, next) => {
  try {
    const challenges = await Challenge.find({ isActive: true }).sort({ createdAt: -1 });

    // Mark which challenges the logged-in user has already joined,
    // and include their current progress, so the frontend can render state directly.
    const joinedMap = new Map(
      req.user.joinedChallenges.map((jc) => [jc.challenge.toString(), jc])
    );

    const data = challenges.map((challenge) => {
      const joined = joinedMap.get(challenge._id.toString());
      return {
        _id: challenge._id,
        title: challenge.title,
        description: challenge.description,
        targetValue: challenge.targetValue,
        category: challenge.category,
        unit: challenge.unit,
        pointsReward: challenge.pointsReward,
        joined: Boolean(joined),
        progressValue: joined ? joined.progressValue : 0,
        completed: joined ? joined.completed : false,
      };
    });

    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

// @desc    Join a challenge
// @route   POST /api/challenges/join/:id
// @access  Private
const joinChallenge = async (req, res, next) => {
  try {
    const challenge = await Challenge.findById(req.params.id);
    if (!challenge || !challenge.isActive) {
      return res.status(404).json({ success: false, message: 'Challenge not found' });
    }

    const user = await User.findById(req.user._id);

    const alreadyJoined = user.joinedChallenges.some(
      (jc) => jc.challenge.toString() === challenge._id.toString()
    );
    if (alreadyJoined) {
      return res.status(400).json({ success: false, message: 'You have already joined this challenge' });
    }

    user.joinedChallenges.push({ challenge: challenge._id, progressValue: 0, completed: false });
    await user.save();

    return res.status(200).json({ success: true, message: 'Challenge joined successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Leave a challenge
// @route   DELETE /api/challenges/leave/:id
// @access  Private
const leaveChallenge = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    const beforeCount = user.joinedChallenges.length;
    user.joinedChallenges = user.joinedChallenges.filter(
      (jc) => jc.challenge.toString() !== req.params.id
    );

    if (user.joinedChallenges.length === beforeCount) {
      return res.status(400).json({ success: false, message: 'You have not joined this challenge' });
    }

    await user.save();
    return res.status(200).json({ success: true, message: 'Challenge left successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getChallenges, joinChallenge, leaveChallenge };
