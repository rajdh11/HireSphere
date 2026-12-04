const express = require('express');
const router = express.Router();
const {
    createJob,
    getAllJobs,
    getJobById,
    getRecruiterJobs,
    updateJob,
    deleteJob,
    toggleSaveJob,
    getSavedJobs,
    getJobSkillMatch,
    getRecruiterAnalytics,
} = require('../controllers/jobController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Public job search & discovery
router.get('/', getAllJobs);

// Specific named routes (MUST stay above /:id)
router.get('/my-jobs', protect, authorize('recruiter'), getRecruiterJobs);
router.get('/analytics/recruiter', protect, authorize('recruiter'), getRecruiterAnalytics);
router.get('/saved', protect, authorize('candidate'), getSavedJobs);

// Recruiter job creation
router.post('/', protect, authorize('recruiter'), createJob);

// Dynamic :id routes
router.get('/:id', getJobById);
router.get('/:id/match', protect, authorize('candidate'), getJobSkillMatch);
router.put('/:id', protect, authorize('recruiter'), updateJob);
router.delete('/:id', protect, authorize('recruiter'), deleteJob);
router.post('/:id/save', protect, authorize('candidate'), toggleSaveJob);

module.exports = router;
