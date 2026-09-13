// routes/activityRoutes.js
const express = require('express');
const router = express.Router();
const { submitActivity, getActivityHistory } = require('../controllers/activityController');
const { protect } = require('../middleware/authMiddleware');
const { activityValidation } = require('../middleware/validateMiddleware');

router.post('/', protect, activityValidation, submitActivity);
router.get('/history', protect, getActivityHistory);

module.exports = router;
