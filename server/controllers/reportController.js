const Report = require('../models/Report');

// @desc    Submit a report against a job or user
// @route   POST /api/reports
const createReport = async (req, res) => {
    try {
        const { targetType, targetJobId, targetUserId, reason, details } = req.body;

        if (!['job', 'user'].includes(targetType)) {
            return res.status(400).json({ success: false, message: "targetType must be 'job' or 'user'" });
        }
        if (!reason || !reason.trim()) {
            return res.status(400).json({ success: false, message: 'Please provide a reason' });
        }
        if (targetType === 'job' && !targetJobId) {
            return res.status(400).json({ success: false, message: 'targetJobId is required' });
        }
        if (targetType === 'user' && !targetUserId) {
            return res.status(400).json({ success: false, message: 'targetUserId is required' });
        }

        const report = await Report.create({
            reporterId: req.user._id,
            targetType,
            targetJobId: targetType === 'job' ? targetJobId : null,
            targetUserId: targetType === 'user' ? targetUserId : null,
            reason: reason.trim(),
            details: details ? details.trim() : '',
        });

        res.status(201).json({
            success: true,
            message: 'Report submitted for admin review',
            report,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = { createReport };
