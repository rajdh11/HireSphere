const express = require('express');
const router = express.Router();
const {
    applyToJob,
    getMyApplications,
    getJobApplications,
    updateApplicationStatus,
    getRecruiterStats,
    downloadOfferLetter,
} = require('../controllers/applicationController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadResumeMiddleware } = require('../middleware/uploadMiddleware');

// Candidate routes
router.post('/apply/:jobId', protect, authorize('candidate'), uploadResumeMiddleware, applyToJob);
router.get('/my-applications', protect, authorize('candidate'), getMyApplications);

// Recruiter routes
router.get('/recruiter/stats', protect, authorize('recruiter'), getRecruiterStats);
router.get('/job/:jobId', protect, authorize('recruiter'), getJobApplications);
router.patch('/:id/status', protect, authorize('recruiter'), updateApplicationStatus);

// Shared (candidate or recruiter of the job)
router.get('/:id/offer-letter', protect, authorize('candidate', 'recruiter'), downloadOfferLetter);

module.exports = router;
