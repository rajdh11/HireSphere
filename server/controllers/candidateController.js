const pdfParse = require('pdf-parse');
const CandidateProfile = require('../models/CandidateProfile');
const cloudinary = require('../config/cloudinary');

const getSignedResumeUrl = (publicId, fallbackUrl) => {
    if (!publicId) return fallbackUrl || '';
    return cloudinary.utils.private_download_url(publicId, 'pdf', {
        resource_type: 'image',
        type: 'upload',
        attachment: false,
    });
};

// @desc    Get logged-in candidate profile
// @route   GET /api/candidates/profile
const getMyProfile = async (req, res) => {
    try {
        const profile = await CandidateProfile.findOne({ userId: req.user._id }).populate(
            'userId',
            'name email'
        );

        if (!profile) {
            return res.status(404).json({ success: false, message: 'Profile not created yet' });
        }

        const profileObj = profile.toObject();
        profileObj.resumeUrl = getSignedResumeUrl(profile.resumePublicId, profile.resumeUrl);

        res.json({ success: true, profile: profileObj });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Create or update candidate profile
// @route   PUT /api/candidates/profile
const updateProfile = async (req, res) => {
    try {
        let profile = await CandidateProfile.findOne({ userId: req.user._id });

        if (!profile) {
            profile = new CandidateProfile({ userId: req.user._id });
        }

        const updatableFields = [
            'headline',
            'phone',
            'location',
            'linkedin',
            'github',
            'skills',
            'education',
            'experience',
            'certifications',
            'projects',
        ];

        updatableFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                profile[field] = req.body[field];
            }
        });

        await profile.save();

        res.json({ success: true, profile });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Upload or replace PDF resume
// @route   POST /api/candidates/resume
const uploadResume = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Please attach a PDF file' });
        }

        let profile = await CandidateProfile.findOne({ userId: req.user._id });
        if (!profile) {
            profile = new CandidateProfile({ userId: req.user._id });
        }

        // Delete old resume from Cloudinary if candidate is replacing it
        if (profile.resumePublicId) {
            await cloudinary.uploader.destroy(profile.resumePublicId);
        }

        // Convert memory buffer to base64 Data URI for Cloudinary
        const fileBase64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;

        const result = await cloudinary.uploader.upload(fileBase64, {
            folder: 'hiresphere/resumes',
            resource_type: 'auto',
        });

        profile.resumeUrl = result.secure_url;
        profile.resumePublicId = result.public_id;
        await profile.save();

        res.json({
            success: true,
            message: 'Resume uploaded successfully',
            resumeUrl: getSignedResumeUrl(profile.resumePublicId, profile.resumeUrl),
            completionPercentage: profile.completionPercentage,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Upload or replace candidate profile picture
// @route   POST /api/candidates/avatar
const uploadAvatar = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Please attach an image file' });
        }

        let profile = await CandidateProfile.findOne({ userId: req.user._id });
        if (!profile) {
            profile = new CandidateProfile({ userId: req.user._id });
        }

        if (profile.avatarPublicId) {
            await cloudinary.uploader.destroy(profile.avatarPublicId);
        }

        const fileBase64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
        const result = await cloudinary.uploader.upload(fileBase64, {
            folder: 'hiresphere/avatars',
            resource_type: 'image',
        });

        profile.avatarUrl = result.secure_url;
        profile.avatarPublicId = result.public_id;
        await profile.save();

        res.json({
            success: true,
            message: 'Profile picture updated successfully',
            avatarUrl: profile.avatarUrl,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const KNOWN_SKILLS = [
    'JavaScript', 'TypeScript', 'React', 'Next.js', 'Redux', 'Vue', 'Angular',
    'Node.js', 'Express', 'MongoDB', 'Mongoose', 'PostgreSQL', 'MySQL', 'SQL',
    'Python', 'Django', 'Flask', 'Java', 'Spring Boot', 'C++', 'C#', '.NET',
    'HTML', 'CSS', 'Bootstrap', 'Tailwind CSS', 'Sass',
    'REST API', 'GraphQL', 'JWT', 'OAuth', 'Docker', 'Kubernetes', 'AWS', 'Azure',
    'Git', 'GitHub', 'CI/CD', 'Linux', 'Socket.IO', 'Redis', 'Jest', 'Figma',
];

// @desc    Parse PDF resume and return extracted fields for candidate review (does not auto-save)
// @route   POST /api/candidates/parse-resume
const parseResume = async (req, res) => {
    try {
        let pdfBuffer = req.file?.buffer;

        if (!pdfBuffer) {
            const profile = await CandidateProfile.findOne({ userId: req.user._id }).select(
                'resumeUrl resumePublicId'
            );
            if (!profile?.resumeUrl) {
                return res.status(400).json({
                    success: false,
                    message: 'Please attach or upload a PDF resume first',
                });
            }

            let response = await fetch(profile.resumeUrl);
            if (!response.ok && profile.resumePublicId) {
                const signedImagePdfUrl = cloudinary.utils.private_download_url(
                    profile.resumePublicId,
                    'pdf',
                    { resource_type: 'image', type: 'upload' }
                );
                response = await fetch(signedImagePdfUrl);
                if (!response.ok) {
                    const signedRawPdfUrl = cloudinary.utils.private_download_url(
                        profile.resumePublicId,
                        'pdf',
                        { resource_type: 'raw', type: 'upload' }
                    );
                    response = await fetch(signedRawPdfUrl);
                }
            }

            if (!response.ok) {
                return res.status(400).json({
                    success: false,
                    message: 'Could not download saved resume PDF for parsing',
                });
            }
            pdfBuffer = Buffer.from(await response.arrayBuffer());
        }

        const parsed = await pdfParse(pdfBuffer);
        const rawText = (parsed.text || '').replace(/\r/g, '');
        const lines = rawText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean);

        const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
        const phoneMatch = rawText.match(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}/);
        const linkedinMatch = rawText.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[^\s|,)]+/i);
        const githubMatch = rawText.match(/https?:\/\/(?:www\.)?github\.com\/[^\s|,)]+/i);
        const expMatch = rawText.match(/(\d+\+?\s*(?:years?|yrs?)(?:\s+of)?\s+experience)/i);

        const extractedSkills = KNOWN_SKILLS.filter((skill) => {
            const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            return new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, 'i').test(rawText);
        });

        // First short non-email/non-url line is usually the candidate's name
        const probableName =
            lines.find(
                (line) =>
                    line.length >= 3 &&
                    line.length <= 45 &&
                    !line.includes('@') &&
                    !line.includes('http') &&
                    !/\d{4}/.test(line)
            ) || '';

        res.json({
            success: true,
            message: 'Resume parsed. Please review the extracted details before saving.',
            extracted: {
                name: probableName,
                email: emailMatch ? emailMatch[0] : '',
                phone: phoneMatch ? phoneMatch[0].trim() : '',
                linkedin: linkedinMatch ? linkedinMatch[0] : '',
                github: githubMatch ? githubMatch[0] : '',
                skills: extractedSkills,
                experienceSummary: expMatch ? expMatch[1] : '',
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: `Resume parsing failed: ${error.message}` });
    }
};

module.exports = { getMyProfile, updateProfile, uploadResume, uploadAvatar, parseResume };