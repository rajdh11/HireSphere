const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
    {
        companyId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Company',
            required: true,
        },
        postedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        title: {
            type: String,
            required: [true, 'Job title is required'],
            trim: true,
        },
        description: {
            type: String,
            required: [true, 'Job description is required'],
        },
        responsibilities: {
            type: String,
            default: '',
        },
        qualifications: {
            type: String,
            default: '',
        },
        jobType: {
            type: String,
            enum: ['Full-Time', 'Part-Time', 'Internship', 'Contract', 'Remote'],
            default: 'Full-Time',
        },
        location: {
            type: String,
            required: [true, 'Job location is required'],
            trim: true,
        },
        experience: {
            type: String,
            required: [true, 'Experience requirement is required'],
            trim: true,
        },
        salaryRange: {
            min: { type: Number, default: 0 },
            max: { type: Number, default: 0 },
        },
        requiredSkills: [
            {
                type: String,
                trim: true,
            },
        ],
        deadline: {
            type: Date,
            required: [true, 'Application deadline is required'],
        },
        vacancyCount: {
            type: Number,
            required: true,
            default: 1,
            min: 1,
        },
        status: {
            type: String,
            enum: ['open', 'closed'],
            default: 'open',
        },
        applicantsCount: {
            type: Number,
            default: 0,
        },
    },
    { timestamps: true }
);

// Index for keyword search in Step 6
jobSchema.index({ title: 'text', description: 'text', requiredSkills: 'text' });

module.exports = mongoose.model('Job', jobSchema);