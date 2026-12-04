const mongoose = require('mongoose');

const candidateProfileSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            unique: true,
        },
        headline: { type: String, trim: true },
        phone: { type: String, trim: true },
        location: { type: String, trim: true },
        linkedin: { type: String, trim: true },
        github: { type: String, trim: true },
        skills: [{ type: String, trim: true }],
        education: [
            {
                institution: { type: String, required: true },
                degree: { type: String, required: true },
                fieldOfStudy: String,
                startYear: Number,
                endYear: Number,
            },
        ],
        experience: [
            {
                company: { type: String, required: true },
                role: { type: String, required: true },
                startDate: String,
                endDate: String,
                description: String,
            },
        ],
        certifications: [
            {
                name: String,
                issuer: String,
                year: Number,
            },
        ],
        projects: [
            {
                title: String,
                description: String,
                techStack: [String],
                link: String,
            },
        ],
        avatarUrl: { type: String, default: '' },
        avatarPublicId: { type: String, default: '' },
        resumeUrl: { type: String, default: '' },
        resumePublicId: { type: String, default: '' },
        completionPercentage: { type: Number, default: 0 },
    },
    { timestamps: true }
);

// Automatically calculate profile completion (5 sections x 20% = 100%)
candidateProfileSchema.pre('save', function () {
    let score = 0;

    if (this.phone && this.location) score += 20;
    if (this.skills && this.skills.length > 0) score += 20;
    if (this.education && this.education.length > 0) score += 20;
    if ((this.experience && this.experience.length > 0) || (this.projects && this.projects.length > 0)) {
        score += 20;
    }
    if (this.resumeUrl) score += 20;

    this.completionPercentage = score;
});

module.exports = mongoose.model('CandidateProfile', candidateProfileSchema);