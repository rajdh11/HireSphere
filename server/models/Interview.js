const mongoose = require('mongoose');

const interviewSchema = new mongoose.Schema(
    {
        applicationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Application',
            required: true,
        },
        jobId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Job',
            required: true,
        },
        candidateId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        recruiterId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        roundNumber: {
            type: Number,
            default: 1,
            min: 1,
        },
        roundName: {
            type: String,
            required: [true, 'Round name is required (e.g., Technical Round 1)'],
            trim: true,
        },
        scheduledAt: {
            type: Date,
            required: [true, 'Interview date and time are required'],
        },
        durationMinutes: {
            type: Number,
            default: 45,
        },
        mode: {
            type: String,
            enum: ['Online', 'In-Person', 'Phone'],
            default: 'Online',
        },
        meetingLink: {
            type: String,
            trim: true,
            default: '',
        },
        location: {
            type: String,
            trim: true,
            default: '',
        },
        notes: {
            type: String,
            default: '',
        },
        status: {
            type: String,
            enum: ['Scheduled', 'Rescheduled', 'Completed', 'Cancelled'],
            default: 'Scheduled',
        },
        scorecard: {
            technicalScore: { type: Number, min: 1, max: 5 },
            communicationScore: { type: Number, min: 1, max: 5 },
            problemSolvingScore: { type: Number, min: 1, max: 5 },
            culturalFitScore: { type: Number, min: 1, max: 5 },
            overallRating: { type: Number, min: 1, max: 5 },
            strengths: { type: String, default: '' },
            weaknesses: { type: String, default: '' },
            recommendation: {
                type: String,
                enum: ['Strong Hire', 'Hire', 'Hold', 'No Hire'],
            },
            evaluatedAt: { type: Date },
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Interview', interviewSchema);