const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Verify JWT token and attach user to request
const protect = async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            req.user = await User.findById(decoded.id).select('-password');

            if (!req.user) {
                return res.status(401).json({ success: false, message: 'User not found' });
            }

            if (!req.user.isActive) {
                return res.status(403).json({ success: false, message: 'Account is deactivated' });
            }

            return next();
        } catch (error) {
            return res.status(401).json({ success: false, message: 'Not authorized, invalid token' });
        }
    }

    return res.status(401).json({ success: false, message: 'Not authorized, no token provided' });
};

// Restrict access by role (e.g., authorize('admin', 'recruiter'))
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `Role '${req.user.role}' is not allowed to access this route`,
            });
        }
        next();
    };
};

module.exports = { protect, authorize };