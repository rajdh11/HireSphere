const Job = require('../models/Job');
const Company = require('../models/Company');
const SavedJob = require('../models/SavedJob');
const Application = require('../models/Application');
const CandidateProfile = require('../models/CandidateProfile');

// @desc    Create a new job posting (Approved recruiters only)
// @route   POST /api/jobs
const createJob = async (req, res) => {
  try {
    const company = await Company.findOne({ recruiterId: req.user._id });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Please create a company profile before posting a job',
      });
    }

    if (company.verificationStatus !== 'approved') {
      return res.status(403).json({
        success: false,
        message: `Cannot post jobs while company status is '${company.verificationStatus}'`,
      });
    }

    const job = await Job.create({
      ...req.body,
      companyId: company._id,
      postedBy: req.user._id,
    });

    res.status(201).json({ success: true, job });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Search, filter, sort, and paginate open jobs
// @route   GET /api/jobs
const getAllJobs = async (req, res) => {
  try {
    const {
      keyword,
      location,
      jobType,
      experience,
      company,
      minSalary,
      page = 1,
      limit = 10,
    } = req.query;

    // Only show open jobs to job seekers
    const query = { status: 'open' };

    // 1. Keyword search across job title, description, skills, and company name
    if (keyword) {
      const matchingCompanies = await Company.find({
        name: { $regex: keyword, $options: 'i' },
      }).select('_id');
      const companyIds = matchingCompanies.map((c) => c._id);

      query.$or = [
        { title: { $regex: keyword, $options: 'i' } },
        { description: { $regex: keyword, $options: 'i' } },
        { requiredSkills: { $in: [new RegExp(keyword, 'i')] } },
        { companyId: { $in: companyIds } },
      ];
    }

    // 2. Individual filters
    if (location) {
      query.location = { $regex: location, $options: 'i' };
    }
    if (jobType) {
      query.jobType = jobType;
    }
    if (experience) {
      query.experience = { $regex: experience, $options: 'i' };
    }
    if (company) {
      query.companyId = company;
    }
    if (minSalary) {
      query['salaryRange.max'] = { $gte: Number(minSalary) };
    }

    // 3. Pagination calculation
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, parseInt(limit, 10));
    const skip = (pageNum - 1) * limitNum;

    const totalJobs = await Job.countDocuments(query);
    const jobs = await Job.find(query)
      .populate('companyId', 'name logo location industry')
      .sort({ createdAt: -1 }) // Most recently posted first
      .skip(skip)
      .limit(limitNum);

    res.json({
      success: true,
      totalJobs,
      totalPages: Math.ceil(totalJobs / limitNum),
      currentPage: pageNum,
      jobs,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single job full details
// @route   GET /api/jobs/:id
const getJobById = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).populate(
      'companyId',
      'name logo description industry location website'
    );

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    res.json({ success: true, job });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all jobs posted by logged-in recruiter
// @route   GET /api/jobs/my-jobs
const getRecruiterJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ postedBy: req.user._id })
      .populate('companyId', 'name logo location')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: jobs.length, jobs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update or close a job posting
// @route   PUT /api/jobs/:id
const updateJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this job' });
    }

    const updatedJob = await Job.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.json({ success: true, job: updatedJob });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a job posting
// @route   DELETE /api/jobs/:id
const deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this job' });
    }

    await job.deleteOne();
    res.json({ success: true, message: 'Job deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Save or remove a job from candidate wishlist (toggle)
// @route   POST /api/jobs/:id/save
const toggleSaveJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    const existingSave = await SavedJob.findOne({
      candidateId: req.user._id,
      jobId: req.params.id,
    });

    if (existingSave) {
      await existingSave.deleteOne();
      return res.json({ success: true, saved: false, message: 'Job removed from saved list' });
    }

    await SavedJob.create({
      candidateId: req.user._id,
      jobId: req.params.id,
    });

    res.status(201).json({ success: true, saved: true, message: 'Job saved to wishlist' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all saved jobs for logged-in candidate
// @route   GET /api/jobs/saved
const getSavedJobs = async (req, res) => {
  try {
    const savedRecords = await SavedJob.find({ candidateId: req.user._id })
      .populate({
        path: 'jobId',
        populate: { path: 'companyId', select: 'name logo location' },
      })
      .sort({ createdAt: -1 });

    res.json({ success: true, count: savedRecords.length, savedJobs: savedRecords });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get transparent skill match percentage for a job against logged-in candidate profile
// @route   GET /api/jobs/:id/match
const getJobSkillMatch = async (req, res) => {
  try {
    const [job, profile] = await Promise.all([
      Job.findById(req.params.id).select('title requiredSkills'),
      CandidateProfile.findOne({ userId: req.user._id }).select('skills'),
    ]);

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    const required = (job.requiredSkills || []).filter(Boolean);
    const candidateSkills = (profile?.skills || []).map((s) => s.trim().toLowerCase());

    const matchedSkills = [];
    const missingSkills = [];

    required.forEach((reqSkill) => {
      const normalized = reqSkill.trim().toLowerCase();
      const isMatch = candidateSkills.some(
        (cs) => cs === normalized || cs.includes(normalized) || normalized.includes(cs)
      );
      if (isMatch) matchedSkills.push(reqSkill);
      else missingSkills.push(reqSkill);
    });

    const matchPercentage =
      required.length > 0 ? Math.round((matchedSkills.length / required.length) * 100) : 100;

    res.json({
      success: true,
      matchPercentage,
      matchedSkills,
      missingSkills,
      totalRequired: required.length,
      disclaimer:
        'Skill match is an informational guide comparing your profile skills with listed job skills, not an automated hiring decision.',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Recruiter hiring funnel & aggregation analytics
// @route   GET /api/jobs/analytics/recruiter
const getRecruiterAnalytics = async (req, res) => {
  try {
    const jobs = await Job.find({ postedBy: req.user._id }).select('_id title status applicantsCount');
    const jobIds = jobs.map((j) => j._id);

    const [stageBreakdown, applicationsPerJob] = await Promise.all([
      Application.aggregate([
        { $match: { jobId: { $in: jobIds } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Application.aggregate([
        { $match: { jobId: { $in: jobIds } } },
        { $group: { _id: '$jobId', total: { $sum: 1 } } },
        {
          $lookup: {
            from: 'jobs',
            localField: '_id',
            foreignField: '_id',
            as: 'job',
          },
        },
        { $unwind: '$job' },
        { $project: { _id: 1, title: '$job.title', total: 1 } },
        { $sort: { total: -1 } },
      ]),
    ]);

    const totalApplications = stageBreakdown.reduce((sum, s) => sum + s.count, 0);
    const selectedCount = stageBreakdown.find((s) => s._id === 'Selected')?.count || 0;
    const selectionRate =
      totalApplications > 0 ? Math.round((selectedCount / totalApplications) * 100) : 0;

    res.json({
      success: true,
      analytics: {
        totalJobs: jobs.length,
        openJobs: jobs.filter((j) => j.status === 'open').length,
        totalApplications,
        selectedCount,
        selectionRate,
        stageBreakdown,
        applicationsPerJob,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createJob,
  getAllJobs,
  getJobById,
  getRecruiterJobs,
  updateJob,
  deleteJob,
  toggleSaveJob,
  getSavedJobs,
  getJobSkillMatch,
  getRecruiterAnalytics,
};
