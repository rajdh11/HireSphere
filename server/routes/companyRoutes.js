const express = require('express');
const router = express.Router();
const { saveCompanyProfile, getMyCompany } = require('../controllers/companyController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.post('/', protect, authorize('recruiter'), saveCompanyProfile);
router.get('/my-company', protect, authorize('recruiter'), getMyCompany);

module.exports = router;