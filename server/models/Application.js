const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
    {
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
        candidateProfileId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'CandidateProfile',
        },
        resumeUrl: {
            type: String,
            required: [true, 'A resume is required to apply'],
        },
        coverLetter: {
            type: String,
            default: '',
        },
        status: {
            type: String,
            enum: [
                'Applied',
                'Under Review',
                'Shortlisted',
                'Interview Scheduled',
                'Selected',
                'Rejected',
            ],
            default: 'Applied',
        },
        statusHistory: [
            {
                status: { type: String, required: true },
                updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
                updatedAt: { type: Date, default: Date.now },
            },
        ],
        recruiterNotes: [
            {
                note: { type: String, required: true },
                addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
                createdAt: { type: Date, default: Date.now },
            },
        ],
    },
    { timestamps: true }
);

// Prevent duplicate applications for the same job by the same candidate
applicationSchema.index({ jobId: 1, candidateId: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);