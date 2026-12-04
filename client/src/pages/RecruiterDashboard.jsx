import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Briefcase, Users, Trash2, AlertTriangle, CheckCircle } from 'lucide-react';
import api from '../api/axios';

const RecruiterDashboard = () => {
    const [company, setCompany] = useState(null);
    const [jobs, setJobs] = useState([]);
    const [stats, setStats] = useState({ totalJobs: 0, activeJobs: 0, totalApplications: 0 });
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);

    // Create Job Form Toggle & State
    const [showJobForm, setShowJobForm] = useState(false);
    const [creating, setCreating] = useState(false);
    const [feedback, setFeedback] = useState({ type: '', text: '' });
    const [jobForm, setJobForm] = useState({
        title: '',
        jobType: 'Full-Time',
        location: '',
        experience: '',
        minSalary: '',
        maxSalary: '',
        requiredSkills: '',
        vacancyCount: 1,
        deadline: '',
        description: '',
        responsibilities: '',
        qualifications: '',
    });

    const loadDashboard = async () => {
        setLoading(true);
        try {
            const [companyRes, jobsRes, statsRes, analyticsRes] = await Promise.allSettled([
                api.get('/companies/my-company'),
                api.get('/jobs/my-jobs'),
                api.get('/applications/recruiter/stats'),
                api.get('/jobs/analytics/recruiter'),
            ]);

            if (companyRes.status === 'fulfilled') {
                setCompany(companyRes.value.data.company);
            }
            if (jobsRes.status === 'fulfilled') {
                setJobs(jobsRes.value.data.jobs || []);
            }
            if (statsRes.status === 'fulfilled') {
                setStats(statsRes.value.data.stats);
            }
            if (analyticsRes.status === 'fulfilled') {
                setAnalytics(analyticsRes.value.data.analytics);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboard();
    }, []);

    const handleJobInput = (e) => {
        setJobForm({ ...jobForm, [e.target.name]: e.target.value });
    };

    const handleCreateJob = async (e) => {
        e.preventDefault();
        setCreating(true);
        setFeedback({ type: '', text: '' });

        try {
            const payload = {
                title: jobForm.title,
                jobType: jobForm.jobType,
                location: jobForm.location,
                experience: jobForm.experience,
                salaryRange: {
                    min: Number(jobForm.minSalary) || 0,
                    max: Number(jobForm.maxSalary) || 0,
                },
                requiredSkills: jobForm.requiredSkills
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                vacancyCount: Number(jobForm.vacancyCount) || 1,
                deadline: jobForm.deadline,
                description: jobForm.description,
                responsibilities: jobForm.responsibilities,
                qualifications: jobForm.qualifications,
            };

            await api.post('/jobs', payload);
            setFeedback({ type: 'success', text: 'New job posted successfully!' });
            setShowJobForm(false);
            setJobForm({
                title: '',
                jobType: 'Full-Time',
                location: '',
                experience: '',
                minSalary: '',
                maxSalary: '',
                requiredSkills: '',
                vacancyCount: 1,
                deadline: '',
                description: '',
                responsibilities: '',
                qualifications: '',
            });
            loadDashboard();
        } catch (err) {
            setFeedback({
                type: 'danger',
                text: err.response?.data?.message || 'Failed to create job posting',
            });
        } finally {
            setCreating(false);
        }
    };

    const handleToggleJobStatus = async (job) => {
        const nextStatus = job.status === 'open' ? 'closed' : 'open';
        try {
            await api.put(`/jobs/${job._id}`, { status: nextStatus });
            loadDashboard();
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to update job status');
        }
    };

    const handleDeleteJob = async (jobId) => {
        if (!window.confirm('Are you sure you want to delete this job posting?')) return;
        try {
            await api.delete(`/jobs/${jobId}`);
            loadDashboard();
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to delete job');
        }
    };

    if (loading) {
        return (
            <div className="container py-5 text-center">
                <div className="spinner-border text-primary" role="status"></div>
            </div>
        );
    }

    const isApproved = company?.verificationStatus === 'approved';

    return (
        <div className="container py-4">
            {/* Header */}
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
                <div>
                    <h1 className="h3 fw-bold mb-1">Recruiter ATS Dashboard</h1>
                    <p className="text-muted small mb-0">
                        {company ? `${company.name} • Status: ${company.verificationStatus.toUpperCase()}` : 'Complete your company profile to start hiring'}
                    </p>
                </div>

                {isApproved ? (
                    <button
                        className="btn btn-primary d-flex align-items-center gap-1"
                        onClick={() => setShowJobForm(!showJobForm)}
                    >
                        <Plus size={18} />
                        <span>{showJobForm ? 'Cancel' : 'Post New Job'}</span>
                    </button>
                ) : (
                    <Link to="/recruiter/company" className="btn btn-warning">
                        Complete Company Verification
                    </Link>
                )}
            </div>

            {/* Company Gate Warning */}
            {!isApproved && (
                <div className="alert alert-warning d-flex align-items-center gap-2 small mb-4">
                    <AlertTriangle size={18} />
                    <span>
                        {!company
                            ? 'You have not registered a company yet. Register your company and get Admin approval to unlock job posting.'
                            : `Your company verification status is currently '${company.verificationStatus}'. You can post jobs once an Admin approves your company.`}
                    </span>
                </div>
            )}

            {feedback.text && (
                <div className={`alert alert-${feedback.type} py-2 small d-flex align-items-center gap-2`}>
                    {feedback.type === 'success' && <CheckCircle size={16} />}
                    <span>{feedback.text}</span>
                </div>
            )}

            {/* Metrics Row */}
            <div className="row g-3 mb-4">
                <div className="col-md-4">
                    <div className="card shadow-sm border-0 p-3">
                        <div className="text-muted small">Total Jobs Posted</div>
                        <div className="h3 fw-bold mb-0">{stats.totalJobs}</div>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="card shadow-sm border-0 p-3">
                        <div className="text-muted small">Active Open Positions</div>
                        <div className="h3 fw-bold text-success mb-0">{stats.activeJobs}</div>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="card shadow-sm border-0 p-3">
                        <div className="text-muted small">Total Applicants Received</div>
                        <div className="h3 fw-bold text-primary mb-0">{stats.totalApplications}</div>
                    </div>
                </div>
            </div>

            {analytics && (
                <div className="card shadow-sm border-0 p-3 mb-4">
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
                        <h6 className="fw-bold mb-0">Hiring Funnel &amp; Selection Analytics</h6>
                        <span className="badge bg-success-subtle text-success">
                            Selection Rate: {analytics.selectionRate}%
                        </span>
                    </div>
                    {analytics.stageBreakdown?.length > 0 ? (
                        <div className="d-flex flex-wrap gap-2">
                            {analytics.stageBreakdown.map((stage) => (
                                <span key={stage._id} className="badge bg-light text-dark border py-2 px-3">
                                    {stage._id}: <strong>{stage.count}</strong>
                                </span>
                            ))}
                        </div>
                    ) : (
                        <p className="text-muted small mb-0">No application stages recorded yet.</p>
                    )}
                </div>
            )}

            {/* Collapsible Create Job Form */}
            {showJobForm && isApproved && (
                <div className="card shadow-sm border-0 p-4 mb-4">
                    <h5 className="fw-bold mb-3">Publish a New Job Opening</h5>
                    <form onSubmit={handleCreateJob}>
                        <div className="row g-3 mb-3">
                            <div className="col-md-6">
                                <label className="form-label small fw-semibold">Job Title *</label>
                                <input
                                    type="text"
                                    name="title"
                                    className="form-control"
                                    placeholder="e.g. Full-Stack MERN Developer"
                                    value={jobForm.title}
                                    onChange={handleJobInput}
                                    required
                                />
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small fw-semibold">Job Type *</label>
                                <select
                                    name="jobType"
                                    className="form-select"
                                    value={jobForm.jobType}
                                    onChange={handleJobInput}
                                >
                                    <option value="Full-Time">Full-Time</option>
                                    <option value="Part-Time">Part-Time</option>
                                    <option value="Internship">Internship</option>
                                    <option value="Contract">Contract</option>
                                    <option value="Remote">Remote</option>
                                </select>
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small fw-semibold">Location *</label>
                                <input
                                    type="text"
                                    name="location"
                                    className="form-control"
                                    placeholder="e.g. Bengaluru / Remote"
                                    value={jobForm.location}
                                    onChange={handleJobInput}
                                    required
                                />
                            </div>
                        </div>

                        <div className="row g-3 mb-3">
                            <div className="col-md-3">
                                <label className="form-label small fw-semibold">Experience *</label>
                                <input
                                    type="text"
                                    name="experience"
                                    className="form-control"
                                    placeholder="e.g. 0-2 years"
                                    value={jobForm.experience}
                                    onChange={handleJobInput}
                                    required
                                />
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small fw-semibold">Min Salary (₹/yr)</label>
                                <input
                                    type="number"
                                    name="minSalary"
                                    className="form-control"
                                    placeholder="e.g. 500000"
                                    value={jobForm.minSalary}
                                    onChange={handleJobInput}
                                />
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small fw-semibold">Max Salary (₹/yr)</label>
                                <input
                                    type="number"
                                    name="maxSalary"
                                    className="form-control"
                                    placeholder="e.g. 800000"
                                    value={jobForm.maxSalary}
                                    onChange={handleJobInput}
                                />
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small fw-semibold">Application Deadline *</label>
                                <input
                                    type="date"
                                    name="deadline"
                                    className="form-control"
                                    value={jobForm.deadline}
                                    onChange={handleJobInput}
                                    required
                                />
                            </div>
                        </div>

                        <div className="row g-3 mb-3">
                            <div className="col-md-9">
                                <label className="form-label small fw-semibold">Required Skills (Comma-separated)</label>
                                <input
                                    type="text"
                                    name="requiredSkills"
                                    className="form-control"
                                    placeholder="e.g. JavaScript, React, Node.js, MongoDB"
                                    value={jobForm.requiredSkills}
                                    onChange={handleJobInput}
                                />
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small fw-semibold">Openings</label>
                                <input
                                    type="number"
                                    name="vacancyCount"
                                    min="1"
                                    className="form-control"
                                    value={jobForm.vacancyCount}
                                    onChange={handleJobInput}
                                />
                            </div>
                        </div>

                        <div className="mb-3">
                            <label className="form-label small fw-semibold">Job Description *</label>
                            <textarea
                                name="description"
                                rows="3"
                                className="form-control"
                                value={jobForm.description}
                                onChange={handleJobInput}
                                required
                            ></textarea>
                        </div>

                        <div className="row g-3 mb-4">
                            <div className="col-md-6">
                                <label className="form-label small fw-semibold">Key Responsibilities</label>
                                <textarea
                                    name="responsibilities"
                                    rows="2"
                                    className="form-control"
                                    value={jobForm.responsibilities}
                                    onChange={handleJobInput}
                                ></textarea>
                            </div>
                            <div className="col-md-6">
                                <label className="form-label small fw-semibold">Qualifications</label>
                                <textarea
                                    name="qualifications"
                                    rows="2"
                                    className="form-control"
                                    value={jobForm.qualifications}
                                    onChange={handleJobInput}
                                ></textarea>
                            </div>
                        </div>

                        <button type="submit" className="btn btn-primary px-4" disabled={creating}>
                            {creating ? 'Publishing...' : 'Publish Job'}
                        </button>
                    </form>
                </div>
            )}

            {/* Posted Jobs Table */}
            <div className="card shadow-sm border-0 p-4">
                <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
                    <Briefcase size={18} className="text-primary" /> Your Job Postings ({jobs.length})
                </h5>

                {jobs.length === 0 ? (
                    <p className="text-muted small mb-0">
                        No jobs posted yet. Click &ldquo;Post New Job&rdquo; above once your company is verified.
                    </p>
                ) : (
                    <div className="table-responsive">
                        <table className="table align-middle mb-0">
                            <thead className="table-light small">
                                <tr>
                                    <th>Role & Location</th>
                                    <th>Type</th>
                                    <th>Applicants</th>
                                    <th>Deadline</th>
                                    <th>Status</th>
                                    <th className="text-end">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {jobs.map((job) => (
                                    <tr key={job._id}>
                                        <td>
                                            <div className="fw-semibold">{job.title}</div>
                                            <div className="text-muted small">{job.location}</div>
                                        </td>
                                        <td>
                                            <span className="badge bg-light text-dark border">{job.jobType}</span>
                                        </td>
                                        <td>
                                            <Link
                                                to={`/recruiter/jobs/${job._id}/applicants`}
                                                className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                                            >
                                                <Users size={14} />
                                                <span>Manage ({job.applicantsCount || 0})</span>
                                            </Link>
                                        </td>
                                        <td className="small text-muted">
                                            {new Date(job.deadline).toLocaleDateString()}
                                        </td>
                                        <td>
                                            <span
                                                className={`badge ${job.status === 'open' ? 'bg-success' : 'bg-secondary'
                                                    }`}
                                            >
                                                {job.status.toUpperCase()}
                                            </span>
                                        </td>
                                        <td className="text-end">
                                            <div className="d-inline-flex gap-2">
                                                <button
                                                    onClick={() => handleToggleJobStatus(job)}
                                                    className="btn btn-sm btn-outline-secondary"
                                                >
                                                    {job.status === 'open' ? 'Close' : 'Reopen'}
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteJob(job._id)}
                                                    className="btn btn-sm btn-outline-danger"
                                                    title="Delete Job"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default RecruiterDashboard;