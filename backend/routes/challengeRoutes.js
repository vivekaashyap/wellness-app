// routes/challengeRoutes.js
const express = require('express');
const router = express.Router();
const { getChallenges, joinChallenge, leaveChallenge } = require('../controllers/challengeController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getChallenges);
router.post('/join/:id', protect, joinChallenge);
router.delete('/leave/:id', protect, leaveChallenge);

module.exports = router;
