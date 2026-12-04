const mongoose = require('mongoose');

const companySchema = new mongoose.Schema(
    {
        recruiterId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            unique: true,
        },
        name: {
            type: String,
            required: [true, 'Company name is required'],
            trim: true,
        },
        logo: {
            type: String,
            default: '',
        },
        description: {
            type: String,
            required: [true, 'Company description is required'],
        },
        industry: {
            type: String,
            required: [true, 'Industry is required'],
            trim: true,
        },
        location: {
            type: String,
            required: [true, 'Location is required'],
            trim: true,
        },
        website: {
            type: String,
            trim: true,
        },
        verificationStatus: {
            type: String,
            enum: ['pending', 'approved', 'rejected'],
            default: 'pending',
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Company', companySchema);