const Interview = require('../models/Interview');
const Application = require('../models/Application');
const Notification = require('../models/Notification');
const { emitToUser } = require('../config/socket');

// @desc    Schedule an interview round for an application (Recruiter only)
// @route   POST /api/interviews
const scheduleInterview = async (req, res) => {
    try {
        const {
            applicationId,
            roundNumber,
            roundName,
            scheduledAt,
            durationMinutes,
            mode,
            meetingLink,
            location,
            notes,
        } = req.body;

        if (!applicationId || !roundName || !scheduledAt) {
            return res.status(400).json({
                success: false,
                message: 'applicationId, roundName, and scheduledAt are required',
            });
        }

        const application = await Application.findById(applicationId).populate('jobId');
        if (!application) {
            return res.status(404).json({ success: false, message: 'Application not found' });
        }

        if (application.jobId.postedBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to schedule interviews for this job',
            });
        }

        // Auto-calculate roundNumber if not explicitly sent
        const existingRoundsCount = await Interview.countDocuments({ applicationId });
        const assignedRound = roundNumber || existingRoundsCount + 1;

        const interview = await Interview.create({
            applicationId,
            jobId: application.jobId._id,
            candidateId: application.candidateId,
            recruiterId: req.user._id,
            roundNumber: assignedRound,
            roundName,
            scheduledAt,
            durationMinutes: durationMinutes || 45,
            mode: mode || 'Online',
            meetingLink: meetingLink || '',
            location: location || '',
            notes: notes || '',
        });

        // Sync application status to 'Interview Scheduled'
        if (application.status !== 'Interview Scheduled') {
            application.status = 'Interview Scheduled';
            application.statusHistory.push({
                status: 'Interview Scheduled',
                updatedBy: req.user._id,
            });
            await application.save();
        }

        // Notify the candidate
        const notif = await Notification.create({
            recipientId: application.candidateId,
            title: `Interview Scheduled: ${roundName}`,
            message: `Your ${roundName} (Round ${assignedRound}) for ${application.jobId.title} is scheduled on ${new Date(scheduledAt).toLocaleString()}.`,
            type: 'interview_scheduled',
            relatedId: interview._id,
        });
        emitToUser(application.candidateId, 'new_notification', notif);

        res.status(201).json({
            success: true,
            message: 'Interview scheduled and candidate notified',
            interview,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get all interviews for logged-in user (Recruiter or Candidate)
// @route   GET /api/interviews
const getMyInterviews = async (req, res) => {
    try {
        const filter =
            req.user.role === 'recruiter'
                ? { recruiterId: req.user._id }
                : { candidateId: req.user._id };

        if (req.query.status) {
            filter.status = req.query.status;
        }

        const interviews = await Interview.find(filter)
            .populate({
                path: 'jobId',
                select: 'title location companyId',
                populate: { path: 'companyId', select: 'name logo' },
            })
            .populate('candidateId', 'name email')
            .populate('recruiterId', 'name email')
            .sort({ scheduledAt: 1 });

        res.json({ success: true, count: interviews.length, interviews });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Reschedule or cancel an interview (Recruiter only)
// @route   PATCH /api/interviews/:id
const updateInterview = async (req, res) => {
    try {
        const interview = await Interview.findById(req.params.id).populate('jobId', 'title');
        if (!interview) {
            return res.status(404).json({ success: false, message: 'Interview not found' });
        }

        if (interview.recruiterId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized to update this interview' });
        }

        const { scheduledAt, mode, meetingLink, location, notes, status } = req.body;

        if (scheduledAt) {
            interview.scheduledAt = scheduledAt;
            if (!status) interview.status = 'Rescheduled';
        }
        if (mode) interview.mode = mode;
        if (meetingLink !== undefined) interview.meetingLink = meetingLink;
        if (location !== undefined) interview.location = location;
        if (notes !== undefined) interview.notes = notes;
        if (status) interview.status = status;

        await interview.save();

        const notif = await Notification.create({
            recipientId: interview.candidateId,
            title: `Interview ${interview.status}: ${interview.roundName}`,
            message: `Your ${interview.roundName} for ${interview.jobId.title} has been marked as ${interview.status}.`,
            type: 'interview_updated',
            relatedId: interview._id,
        });
        emitToUser(interview.candidateId, 'new_notification', notif);

        res.json({ success: true, message: 'Interview updated', interview });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Submit evaluation scorecard after interview (Recruiter only)
// @route   PATCH /api/interviews/:id/scorecard
const submitScorecard = async (req, res) => {
    try {
        const {
            technicalScore,
            communicationScore,
            problemSolvingScore,
            culturalFitScore,
            strengths,
            weaknesses,
            recommendation,
        } = req.body;

        const validRecommendations = ['Strong Hire', 'Hire', 'Hold', 'No Hire'];
        if (!recommendation || !validRecommendations.includes(recommendation)) {
            return res.status(400).json({
                success: false,
                message: "Recommendation must be 'Strong Hire', 'Hire', 'Hold', or 'No Hire'",
            });
        }

        const interview = await Interview.findById(req.params.id);
        if (!interview) {
            return res.status(404).json({ success: false, message: 'Interview not found' });
        }

        if (interview.recruiterId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized to evaluate this interview' });
        }

        // Calculate average overall rating from provided scores
        const scores = [technicalScore, communicationScore, problemSolvingScore, culturalFitScore].filter(
            (s) => typeof s === 'number'
        );
        const overallRating =
            scores.length > 0
                ? Number((scores.reduce((sum, val) => sum + val, 0) / scores.length).toFixed(1))
                : undefined;

        interview.scorecard = {
            technicalScore,
            communicationScore,
            problemSolvingScore,
            culturalFitScore,
            overallRating,
            strengths: strengths || '',
            weaknesses: weaknesses || '',
            recommendation,
            evaluatedAt: new Date(),
        };
        interview.status = 'Completed';

        await interview.save();

        res.json({
            success: true,
            message: 'Evaluation scorecard saved',
            interview,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Download .ics calendar invite for an interview
// @route   GET /api/interviews/:id/calendar
const downloadInterviewCalendar = async (req, res) => {
    try {
        const interview = await Interview.findById(req.params.id)
            .populate('jobId', 'title')
            .populate('candidateId', 'name email')
            .populate('recruiterId', 'name email');

        if (!interview) {
            return res.status(404).json({ success: false, message: 'Interview not found' });
        }

        const isParticipant =
            interview.candidateId._id.toString() === req.user._id.toString() ||
            interview.recruiterId._id.toString() === req.user._id.toString();

        if (!isParticipant) {
            return res.status(403).json({ success: false, message: 'Not authorized to access this calendar event' });
        }

        const formatICSDate = (date) =>
            new Date(date).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

        const start = new Date(interview.scheduledAt);
        const end = new Date(start.getTime() + (interview.durationMinutes || 45) * 60000);
        const summary = `${interview.roundName} - ${interview.jobId?.title || 'Interview'}`;
        const locationText = interview.meetingLink || interview.location || interview.mode;
        const description = `Interview with ${interview.candidateId?.name} (${interview.mode}). ${interview.notes || ''}`.replace(/\n/g, '\\n');

        const icsContent = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//HireSphere ATS//Interview Calendar//EN',
            'BEGIN:VEVENT',
            `UID:interview-${interview._id}@hiresphere`,
            `DTSTAMP:${formatICSDate(new Date())}`,
            `DTSTART:${formatICSDate(start)}`,
            `DTEND:${formatICSDate(end)}`,
            `SUMMARY:${summary}`,
            `DESCRIPTION:${description}`,
            `LOCATION:${locationText}`,
            'END:VEVENT',
            'END:VCALENDAR',
        ].join('\r\n');

        res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
        res.setHeader(
            'Content-Disposition',
            `attachment; filename="interview-round-${interview.roundNumber}.ics"`
        );
        res.send(icsContent);
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = {
    scheduleInterview,
    getMyInterviews,
    updateInterview,
    submitScorecard,
    downloadInterviewCalendar,
};