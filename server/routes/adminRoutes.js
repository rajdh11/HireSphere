const express = require('express');
const router = express.Router();
const {
    getAllCompanies,
    verifyCompany,
    getAllUsers,
    toggleUserStatus,
    getAllJobsAdmin,
    updateJobStatusAdmin,
    deleteJobAdmin,
    getAllReports,
    updateReportStatus,
    getPlatformAnalytics,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect, authorize('admin'));

router.get('/analytics', getPlatformAnalytics);
router.get('/companies', getAllCompanies);
router.patch('/companies/:id/verify', verifyCompany);
router.get('/users', getAllUsers);
router.patch('/users/:id/status', toggleUserStatus);
router.get('/jobs', getAllJobsAdmin);
router.patch('/jobs/:id/status', updateJobStatusAdmin);
router.delete('/jobs/:id', deleteJobAdmin);
router.get('/reports', getAllReports);
router.patch('/reports/:id', updateReportStatus);

module.exports = router;
