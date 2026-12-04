const express = require('express');
const router = express.Router();
const {
    scheduleInterview,
    getMyInterviews,
    updateInterview,
    submitScorecard,
    downloadInterviewCalendar,
} = require('../controllers/interviewController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.post('/', protect, authorize('recruiter'), scheduleInterview);
router.get('/', protect, authorize('recruiter', 'candidate'), getMyInterviews);
router.get('/:id/calendar', protect, authorize('recruiter', 'candidate'), downloadInterviewCalendar);
router.patch('/:id', protect, authorize('recruiter'), updateInterview);
router.patch('/:id/scorecard', protect, authorize('recruiter'), submitScorecard);

module.exports = router;
