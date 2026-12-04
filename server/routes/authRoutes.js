const express = require('express');
const router = express.Router();
const {
    registerUser,
    loginUser,
    getMe,
    updateAccount,
    deactivateAccount,
    forgotPassword,
    resetPassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:token', resetPassword);
router.get('/me', protect, getMe);
router.put('/me', protect, updateAccount);
router.patch('/deactivate', protect, deactivateAccount);

module.exports = router;
