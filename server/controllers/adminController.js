const User = require('../models/User');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const SavedJob = require('../models/SavedJob');
const Report = require('../models/Report');

// @desc    Get all companies (optional ?status=pending filter)
// @route   GET /api/admin/companies
const getAllCompanies = async (req, res) => {
    try {
        const filter = {};
        if (req.query.status) {
            filter.verificationStatus = req.query.status;
        }

        const companies = await Company.find(filter)
            .populate('recruiterId', 'name email')
            .sort({ createdAt: -1 });

        res.json({ success: true, count: companies.length, companies });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Approve or reject a company
// @route   PATCH /api/admin/companies/:id/verify
const verifyCompany = async (req, res) => {
    try {
        const { verificationStatus } = req.body;

        if (!['approved', 'rejected'].includes(verificationStatus)) {
            return res.status(400).json({
                success: false,
                message: "Status must be either 'approved' or 'rejected'",
            });
        }

        const company = await Company.findByIdAndUpdate(
            req.params.id,
            { verificationStatus },
            { new: true }
        );

        if (!company) {
            return res.status(404).json({ success: false, message: 'Company not found' });
        }

        res.json({
            success: true,
            message: `Company ${verificationStatus} successfully`,
            company,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get all registered users (with optional role/search filter)
// @route   GET /api/admin/users
const getAllUsers = async (req, res) => {
    try {
        const filter = {};
        if (req.query.role) {
            filter.role = req.query.role;
        }
        if (req.query.search) {
            filter.$or = [
                { name: { $regex: req.query.search, $options: 'i' } },
                { email: { $regex: req.query.search, $options: 'i' } },
            ];
        }

        const users = await User.find(filter)
            .select('-password -resetPasswordToken -resetPasswordExpires')
            .sort({ createdAt: -1 });

        res.json({ success: true, count: users.length, users });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Suspend/deactivate or reactivate a user account
// @route   PATCH /api/admin/users/:id/status
const toggleUserStatus = async (req, res) => {
    try {
        if (req.params.id === req.user._id.toString()) {
            return res.status(400).json({
                success: false,
                message: 'You cannot deactivate your own admin account',
            });
        }

        const user = await User.findById(req.params.id).select('-password');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const nextStatus =
            typeof req.body.isActive === 'boolean' ? req.body.isActive : !user.isActive;
        user.isActive = nextStatus;
        await user.save();

        res.json({
            success: true,
            message: `User ${user.isActive ? 'activated' : 'suspended'} successfully`,
            user,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get all job postings for moderation
// @route   GET /api/admin/jobs
const getAllJobsAdmin = async (req, res) => {
    try {
        const jobs = await Job.find()
            .populate('companyId', 'name verificationStatus')
            .populate('postedBy', 'name email')
            .sort({ createdAt: -1 });

        res.json({ success: true, count: jobs.length, jobs });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Open or close a job posting (Admin moderation)
// @route   PATCH /api/admin/jobs/:id/status
const updateJobStatusAdmin = async (req, res) => {
    try {
        const { status } = req.body;
        if (!['open', 'closed'].includes(status)) {
            return res.status(400).json({ success: false, message: "Status must be 'open' or 'closed'" });
        }

        const job = await Job.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );
        if (!job) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }

        res.json({ success: true, message: `Job marked as ${status}`, job });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Remove a job posting (Admin moderation)
// @route   DELETE /api/admin/jobs/:id
const deleteJobAdmin = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);
        if (!job) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }

        await Application.deleteMany({ jobId: job._id });
        await SavedJob.deleteMany({ jobId: job._id });
        await job.deleteOne();

        res.json({ success: true, message: 'Job removed by admin' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get all reported jobs & users
// @route   GET /api/admin/reports
const getAllReports = async (req, res) => {
    try {
        const reports = await Report.find()
            .populate('reporterId', 'name email role')
            .populate('targetJobId', 'title location status')
            .populate('targetUserId', 'name email role isActive')
            .sort({ createdAt: -1 });

        res.json({ success: true, count: reports.length, reports });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Update report status & admin notes
// @route   PATCH /api/admin/reports/:id
const updateReportStatus = async (req, res) => {
    try {
        const { status, adminNotes } = req.body;
        if (!['pending', 'reviewed', 'resolved', 'dismissed'].includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid report status' });
        }

        const report = await Report.findByIdAndUpdate(
            req.params.id,
            {
                status,
                adminNotes: adminNotes || '',
                reviewedBy: req.user._id,
            },
            { new: true }
        );

        if (!report) {
            return res.status(404).json({ success: false, message: 'Report not found' });
        }

        res.json({ success: true, message: `Report marked as ${status}`, report });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Platform-wide recruitment & usage analytics via MongoDB aggregation
// @route   GET /api/admin/analytics
const getPlatformAnalytics = async (req, res) => {
    try {
        const [
            usersByRole,
            companiesByStatus,
            jobsByStatus,
            applicationsByStage,
            pendingReportsCount,
            topJobs,
        ] = await Promise.all([
            User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
            Company.aggregate([{ $group: { _id: '$verificationStatus', count: { $sum: 1 } } }]),
            Job.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
            Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
            Report.countDocuments({ status: 'pending' }),
            Job.find()
                .select('title location applicantsCount status')
                .populate('companyId', 'name')
                .sort({ applicantsCount: -1 })
                .limit(5),
        ]);

        const totalApplications = applicationsByStage.reduce((acc, s) => acc + s.count, 0);
        const selectedCount =
            applicationsByStage.find((s) => s._id === 'Selected')?.count || 0;
        const selectionRate =
            totalApplications > 0 ? Math.round((selectedCount / totalApplications) * 100) : 0;

        res.json({
            success: true,
            analytics: {
                usersByRole,
                companiesByStatus,
                jobsByStatus,
                applicationsByStage,
                totalApplications,
                selectionRate,
                pendingReportsCount,
                topJobs,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = {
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
};
