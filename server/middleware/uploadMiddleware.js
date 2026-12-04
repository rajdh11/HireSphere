const multer = require('multer');

const storage = multer.memoryStorage();

const resumeFilter = (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
        cb(null, true);
    } else {
        cb(new Error('Only PDF files are allowed for resumes'), false);
    }
};

const imageFilter = (req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Only JPG, PNG, or WEBP images are allowed for profile pictures'), false);
    }
};

const uploadResume = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
    fileFilter: resumeFilter,
});

const uploadAvatar = multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024 }, // 2MB max
    fileFilter: imageFilter,
});

// Wrapper middleware to return clean JSON errors if file type or size fails
const uploadResumeMiddleware = (req, res, next) => {
    uploadResume.single('resume')(req, res, (err) => {
        if (err) {
            return res.status(400).json({ success: false, message: err.message });
        }
        next();
    });
};

const uploadAvatarMiddleware = (req, res, next) => {
    uploadAvatar.single('avatar')(req, res, (err) => {
        if (err) {
            return res.status(400).json({ success: false, message: err.message });
        }
        next();
    });
};

module.exports = { uploadResumeMiddleware, uploadAvatarMiddleware };
