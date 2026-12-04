const express = require('express');
const router = express.Router();
const {
    getMyProfile,
    updateProfile,
    uploadResume,
    uploadAvatar,
    parseResume,
} = require('../controllers/candidateController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadResumeMiddleware, uploadAvatarMiddleware } = require('../middleware/uploadMiddleware');

router.get('/profile', protect, authorize('candidate'), getMyProfile);
router.put('/profile', protect, authorize('candidate'), updateProfile);
router.post('/resume', protect, authorize('candidate'), uploadResumeMiddleware, uploadResume);
router.post('/avatar', protect, authorize('candidate'), uploadAvatarMiddleware, uploadAvatar);
router.post('/parse-resume', protect, authorize('candidate'), uploadResumeMiddleware, parseResume);

module.exports = router;
