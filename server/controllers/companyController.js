const Company = require('../models/Company');

// @desc    Register or update recruiter's company profile
// @route   POST /api/companies
const saveCompanyProfile = async (req, res) => {
    try {
        const { name, logo, description, industry, location, website } = req.body;

        if (!name || !description || !industry || !location) {
            return res.status(400).json({
                success: false,
                message: 'Name, description, industry, and location are required',
            });
        }

        let company = await Company.findOne({ recruiterId: req.user._id });

        if (company) {
            company.name = name;
            company.logo = logo ?? company.logo;
            company.description = description;
            company.industry = industry;
            company.location = location;
            company.website = website ?? company.website;
            await company.save();

            return res.json({ success: true, message: 'Company updated', company });
        }

        company = await Company.create({
            recruiterId: req.user._id,
            name,
            logo,
            description,
            industry,
            location,
            website,
        });

        res.status(201).json({
            success: true,
            message: 'Company registered and awaiting Admin approval',
            company,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Get logged-in recruiter's company
// @route   GET /api/companies/my-company
const getMyCompany = async (req, res) => {
    try {
        const company = await Company.findOne({ recruiterId: req.user._id });
        if (!company) {
            return res.status(404).json({ success: false, message: 'Company profile not found' });
        }
        res.json({ success: true, company });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = { saveCompanyProfile, getMyCompany };