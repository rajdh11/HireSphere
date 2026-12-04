const PDFDocument = require('pdfkit');
const Application = require('../models/Application');
const Job = require('../models/Job');
const CandidateProfile = require('../models/CandidateProfile');
const Notification = require('../models/Notification');
const cloudinary = require('../config/cloudinary');
const { emitToUser } = require('../config/socket');

// @desc    Apply for a job (uses saved profile resume or newly uploaded PDF)
// @route   POST /api/applications/apply/:jobId
const applyToJob = async (req, res) => {
    try {
        const { jobId } = req.params;
        const job = await Job.findById(jobId);

        if (!job) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }

        // Reject applications to closed or expired jobs
        if (job.status !== 'open') {
            return res.status(400).json({ success: false, message: 'This job is no longer accepting applications' });
        }

        if (new Date() > new Date(job.deadline)) {
            return res.status(400).json({ success: false, message: 'The application deadline has passed' });
        }

        // Prevent duplicate applications
        const existingApp = await Application.findOne({
            jobId,
            candidateId: req.user._id,
        });

        if (existingApp) {
            return res.status(400).json({ success: false, message: 'You have already applied for this job' });
        }

        const profile = await CandidateProfile.findOne({ userId: req.user._id });
        let resumeUrl = profile ? profile.resumeUrl : '';

        // If candidate uploaded a new PDF during application, upload it to Cloudinary
        if (req.file) {
            const fileBase64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
            const result = await cloudinary.uploader.upload(fileBase64, {
                folder: 'hiresphere/resumes',
                resource_type: 'auto',
            });
            resumeUrl = result.secure_url;
        }

        if (!resumeUrl) {
            return res.status(400).json({
                success: false,
                message: 'Please upload a PDF resume or save one in your profile before applying',
            });
        }

        const application = await Application.create({
            jobId,
            candidateId: req.user._id,
            candidateProfileId: profile ? profile._id : undefined,
            resumeUrl,
            coverLetter: req.body.coverLetter || '',
            status: 'Applied',
            statusHistory: [{ status: 'Applied', updatedBy: req.user._id }],
        });

        // Increment total applicants count on the job
        job.applicantsCount += 1;
        await job.save();

        res.status(201).json({
            success: true,
            message: 'Application submitted successfully',
            application,
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ success: false, message: 'You have already applied for this job' });
        }
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get logged-in candidate's applications and status history
// @route   GET /api/applications/my-applications
const getMyApplications = async (req, res) => {
    try {
        const applications = await Application.find({ candidateId: req.user._id })
            .populate({
                path: 'jobId',
                select: 'title location jobType status deadline companyId',
                populate: { path: 'companyId', select: 'name logo' },
            })
            .sort({ createdAt: -1 });

        res.json({ success: true, count: applications.length, applications });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get and filter all applicants for a specific job (Recruiter only)
// @route   GET /api/applications/job/:jobId
const getJobApplications = async (req, res) => {
    try {
        const { jobId } = req.params;
        const { status, skill } = req.query;

        const job = await Job.findById(jobId);
        if (!job) {
            return res.status(404).json({ success: false, message: 'Job not found' });
        }

        if (job.postedBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized to view these applicants' });
        }

        const filter = { jobId };
        if (status) {
            filter.status = status;
        }

        let applications = await Application.find(filter)
            .populate('candidateId', 'name email')
            .populate('candidateProfileId', 'headline phone location skills education experience linkedin github')
            .sort({ createdAt: -1 });

        // Filter by candidate skill if ?skill=React is provided
        if (skill) {
            const skillRegex = new RegExp(skill, 'i');
            applications = applications.filter((app) =>
                app.candidateProfileId?.skills?.some((s) => skillRegex.test(s))
            );
        }

        res.json({ success: true, count: applications.length, applications });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Update application status and optionally add an internal recruiter note
// @route   PATCH /api/applications/:id/status
const updateApplicationStatus = async (req, res) => {
    try {
        const { status, note } = req.body;
        const validStatuses = [
            'Applied',
            'Under Review',
            'Shortlisted',
            'Interview Scheduled',
            'Selected',
            'Rejected',
        ];

        if (status && !validStatuses.includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid application status' });
        }

        const application = await Application.findById(req.params.id).populate('jobId');
        if (!application) {
            return res.status(404).json({ success: false, message: 'Application not found' });
        }

        if (application.jobId.postedBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized to update this application' });
        }

        if (status && status !== application.status) {
            application.status = status;
            application.statusHistory.push({
                status,
                updatedBy: req.user._id,
            });
        }

        if (note && note.trim()) {
            application.recruiterNotes.push({
                note: note.trim(),
                addedBy: req.user._id,
            });
        }

        await application.save();

        if (status) {
            const notif = await Notification.create({
                recipientId: application.candidateId,
                title: `Application Status Updated: ${status}`,
                message: `Your application for ${application.jobId.title} is now "${status}".`,
                type: 'application_status',
                relatedId: application._id,
            });
            emitToUser(application.candidateId, 'new_notification', notif);
        }

        res.json({
            success: true,
            message: 'Application updated successfully',
            application,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get recruitment statistics for logged-in recruiter's dashboard
// @route   GET /api/applications/recruiter/stats
const getRecruiterStats = async (req, res) => {
    try {
        const recruiterJobs = await Job.find({ postedBy: req.user._id }).select('_id status');
        const jobIds = recruiterJobs.map((j) => j._id);

        const activeJobs = recruiterJobs.filter((j) => j.status === 'open').length;
        const totalJobs = recruiterJobs.length;

        const statusBreakdown = await Application.aggregate([
            { $match: { jobId: { $in: jobIds } } },
            { $group: { _id: '$status', count: { $sum: 1 } } },
        ]);

        const totalApplications = statusBreakdown.reduce((sum, item) => sum + item.count, 0);

        res.json({
            success: true,
            stats: {
                totalJobs,
                activeJobs,
                totalApplications,
                byStatus: statusBreakdown,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Generate & download Offer Letter PDF for a Selected application
// @route   GET /api/applications/:id/offer-letter
const downloadOfferLetter = async (req, res) => {
    try {
        const application = await Application.findById(req.params.id)
            .populate('candidateId', 'name email')
            .populate({
                path: 'jobId',
                select: 'title location jobType salaryRange postedBy companyId',
                populate: { path: 'companyId', select: 'name location industry website' },
            });

        if (!application) {
            return res.status(404).json({ success: false, message: 'Application not found' });
        }

        const isCandidate = application.candidateId._id.toString() === req.user._id.toString();
        const isRecruiter = application.jobId.postedBy.toString() === req.user._id.toString();
        if (!isCandidate && !isRecruiter) {
            return res.status(403).json({ success: false, message: 'Not authorized to access this offer letter' });
        }

        if (application.status !== 'Selected') {
            return res.status(400).json({
                success: false,
                message: 'Offer letter is only available for Selected applications',
            });
        }

        const companyName = application.jobId.companyId?.name || 'HireSphere Partner';
        const candidateName = application.candidateId.name;
        const jobTitle = application.jobId.title;
        const salaryMin = application.jobId.salaryRange?.min;
        const salaryMax = application.jobId.salaryRange?.max;
        const salaryText =
            salaryMin || salaryMax
                ? `INR ${Number(salaryMin || 0).toLocaleString('en-IN')} - ${Number(salaryMax || 0).toLocaleString('en-IN')} per annum`
                : 'As per company compensation policy';

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
            'Content-Disposition',
            `attachment; filename="Offer-Letter-${candidateName.replace(/\s+/g, '_')}.pdf"`
        );

        const doc = new PDFDocument({ margin: 50 });
        doc.pipe(res);

        doc.fontSize(22).fillColor('#0d6efd').text(companyName, { align: 'left' });
        doc.fontSize(10).fillColor('#6c757d').text(application.jobId.companyId?.location || '');
        doc.moveDown(1.5);

        doc.fontSize(16).fillColor('#212529').text('OFFER OF EMPLOYMENT', { align: 'center', underline: true });
        doc.moveDown(1.5);

        doc.fontSize(11).fillColor('#212529').text(`Date: ${new Date().toLocaleDateString()}`);
        doc.moveDown(1);
        doc.text(`Dear ${candidateName},`);
        doc.moveDown(0.8);
        doc.text(
            `We are pleased to offer you the position of ${jobTitle} (${application.jobId.jobType}) at ${companyName}, based in ${application.jobId.location}.`
        );
        doc.moveDown(0.8);
        doc.text(`Compensation: ${salaryText}`);
        doc.moveDown(0.8);
        doc.text(
            'Your skills, experience, and interview performance stood out during our selection process, and we are excited to welcome you to our team.'
        );
        doc.moveDown(2);
        doc.text('Sincerely,');
        doc.font('Helvetica-Bold').text(`${companyName} Hiring Team`);
        doc.font('Helvetica').fontSize(9).fillColor('#6c757d').text('Generated via HireSphere ATS');

        doc.end();
    } catch (error) {
        if (!res.headersSent) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
};

module.exports = {
    applyToJob,
    getMyApplications,
    getJobApplications,
    updateApplicationStatus,
    getRecruiterStats,
    downloadOfferLetter,
};