import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    Building2,
    MapPin,
    Briefcase,
    Calendar,
    Users,
    Globe,
    CheckCircle,
    Flag,
    Sparkles,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const JobDetails = () => {
    const { id } = useParams();
    const { user } = useAuth();

    const [job, setJob] = useState(null);
    const [skillMatch, setSkillMatch] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Report Job state
    const [showReportForm, setShowReportForm] = useState(false);
    const [reportReason, setReportReason] = useState('');
    const [reportDetails, setReportDetails] = useState('');
    const [reportMessage, setReportMessage] = useState('');

    // Application Form State
    const [coverLetter, setCoverLetter] = useState('');
    const [resumeFile, setResumeFile] = useState(null);
    const [applying, setApplying] = useState(false);
    const [applySuccess, setApplySuccess] = useState('');
    const [applyError, setApplyError] = useState('');

    useEffect(() => {
        const fetchJob = async () => {
            try {
                const { data } = await api.get(`/jobs/${id}`);
                setJob(data.job);
                if (user?.role === 'candidate') {
                    try {
                        const matchRes = await api.get(`/jobs/${id}/match`);
                        setSkillMatch(matchRes.data);
                    } catch {
                        // ignore if profile not created yet
                    }
                }
            } catch (err) {
                setError(err.response?.data?.message || 'Job not found');
            } finally {
                setLoading(false);
            }
        };
        fetchJob();
    }, [id, user?.role]);

    const handleApply = async (e) => {
        e.preventDefault();
        setApplying(true);
        setApplyError('');
        setApplySuccess('');

        try {
            if (resumeFile) {
                const formData = new FormData();
                formData.append('resume', resumeFile);
                formData.append('coverLetter', coverLetter);
                await api.post(`/applications/apply/${id}`, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
            } else {
                await api.post(`/applications/apply/${id}`, { coverLetter });
            }
            setApplySuccess('Application submitted successfully! Track it under My Applications.');
            setCoverLetter('');
            setResumeFile(null);
        } catch (err) {
            setApplyError(err.response?.data?.message || 'Failed to submit application');
        } finally {
            setApplying(false);
        }
    };

    if (loading) {
        return (
            <div className="container py-5 text-center">
                <div className="spinner-border text-primary" role="status"></div>
            </div>
        );
    }

    if (error || !job) {
        return (
            <div className="container py-5">
                <div className="alert alert-danger">{error || 'Job not found'}</div>
                <Link to="/jobs" className="btn btn-outline-primary btn-sm">
                    Back to Jobs
                </Link>
            </div>
        );
    }

    return (
        <div className="container py-4">
            <Link to="/jobs" className="btn btn-link text-decoration-none ps-0 mb-3 d-inline-flex align-items-center gap-1">
                <ArrowLeft size={16} /> Back to All Jobs
            </Link>

            <div className="row g-4">
                {/* Left Column: Full Job & Company Details */}
                <div className="col-lg-8">
                    <div className="card shadow-sm border-0 p-4 mb-4">
                        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
                            <div>
                                <h1 className="h3 fw-bold mb-1">{job.title}</h1>
                                <div className="text-muted d-flex align-items-center gap-2">
                                    <Building2 size={16} className="text-primary" />
                                    <span className="fw-semibold">{job.companyId?.name}</span>
                                    <span>•</span>
                                    <span>{job.companyId?.industry}</span>
                                </div>
                            </div>
                            <span className="badge bg-primary fs-6 fw-normal">{job.jobType}</span>
                        </div>

                        <div className="row g-3 bg-light rounded p-3 mb-4 small">
                            <div className="col-sm-6 col-md-3">
                                <div className="text-muted">Location</div>
                                <div className="fw-semibold d-flex align-items-center gap-1">
                                    <MapPin size={14} /> {job.location}
                                </div>
                            </div>
                            <div className="col-sm-6 col-md-3">
                                <div className="text-muted">Experience</div>
                                <div className="fw-semibold d-flex align-items-center gap-1">
                                    <Briefcase size={14} /> {job.experience}
                                </div>
                            </div>
                            <div className="col-sm-6 col-md-3">
                                <div className="text-muted">Openings</div>
                                <div className="fw-semibold d-flex align-items-center gap-1">
                                    <Users size={14} /> {job.vacancyCount} Vacancy
                                </div>
                            </div>
                            <div className="col-sm-6 col-md-3">
                                <div className="text-muted">Deadline</div>
                                <div className="fw-semibold d-flex align-items-center gap-1">
                                    <Calendar size={14} /> {new Date(job.deadline).toLocaleDateString()}
                                </div>
                            </div>
                        </div>

                        {job.salaryRange?.max > 0 && (
                            <div className="mb-4">
                                <h6 className="fw-bold text-uppercase small text-muted">Compensation</h6>
                                <p className="fw-bold text-success fs-5 mb-0">
                                    ₹{job.salaryRange.min.toLocaleString('en-IN')} – ₹
                                    {job.salaryRange.max.toLocaleString('en-IN')} per year
                                </p>
                            </div>
                        )}

                        <div className="mb-4">
                            <h5 className="h6 fw-bold">Job Description</h5>
                            <p className="text-secondary" style={{ whiteSpace: 'pre-line' }}>
                                {job.description}
                            </p>
                        </div>

                        {job.responsibilities && (
                            <div className="mb-4">
                                <h5 className="h6 fw-bold">Key Responsibilities</h5>
                                <p className="text-secondary" style={{ whiteSpace: 'pre-line' }}>
                                    {job.responsibilities}
                                </p>
                            </div>
                        )}

                        {job.qualifications && (
                            <div className="mb-4">
                                <h5 className="h6 fw-bold">Qualifications</h5>
                                <p className="text-secondary" style={{ whiteSpace: 'pre-line' }}>
                                    {job.qualifications}
                                </p>
                            </div>
                        )}

                        <div>
                            <h5 className="h6 fw-bold">Required Skills</h5>
                            <div className="d-flex flex-wrap gap-2">
                                {job.requiredSkills?.map((skill, idx) => (
                                    <span key={idx} className="badge bg-primary-subtle text-primary px-3 py-2">
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* About Company Card */}
                    {job.companyId && (
                        <div className="card shadow-sm border-0 p-4">
                            <h5 className="h6 fw-bold mb-2">About {job.companyId.name}</h5>
                            <p className="text-muted small mb-2">{job.companyId.description}</p>
                            {job.companyId.website && (
                                <a
                                    href={job.companyId.website}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="small d-inline-flex align-items-center gap-1"
                                >
                                    <Globe size={14} /> Visit Company Website
                                </a>
                            )}
                        </div>
                    )}
                </div>

                {/* Right Column: Skill Match + Application Box */}
                <div className="col-lg-4">
                    {skillMatch && (
                        <div className="card shadow-sm border-0 p-4 mb-3">
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <h6 className="fw-bold mb-0 d-flex align-items-center gap-1">
                                    <Sparkles size={16} className="text-primary" /> Skill Match
                                </h6>
                                <span className="badge bg-primary fs-6">{skillMatch.matchPercentage}%</span>
                            </div>
                            {skillMatch.matchedSkills.length > 0 && (
                                <div className="mb-2">
                                    <div className="small text-success fw-semibold mb-1">Matched Skills</div>
                                    <div className="d-flex flex-wrap gap-1">
                                        {skillMatch.matchedSkills.map((s) => (
                                            <span key={s} className="badge bg-success-subtle text-success">
                                                {s}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {skillMatch.missingSkills.length > 0 && (
                                <div className="mb-2">
                                    <div className="small text-muted fw-semibold mb-1">Missing Skills</div>
                                    <div className="d-flex flex-wrap gap-1">
                                        {skillMatch.missingSkills.map((s) => (
                                            <span key={s} className="badge bg-light text-dark border">
                                                {s}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                            <p className="text-muted mb-0" style={{ fontSize: '0.75rem' }}>
                                {skillMatch.disclaimer}
                            </p>
                        </div>
                    )}

                    <div className="card shadow-sm border-0 p-4 sticky-top" style={{ top: '85px' }}>
                        <h5 className="fw-bold mb-3">Apply for this Role</h5>

                        {!user ? (
                            <div>
                                <p className="text-muted small">
                                    Sign in with a candidate account to submit your application.
                                </p>
                                <Link to="/login" className="btn btn-primary w-100">
                                    Login to Apply
                                </Link>
                            </div>
                        ) : user.role !== 'candidate' ? (
                            <div className="alert alert-info small mb-0">
                                You are logged in as a <strong>{user.role}</strong>. Only candidates can apply to jobs.
                            </div>
                        ) : applySuccess ? (
                            <div className="alert alert-success small mb-0">
                                <div className="d-flex align-items-center gap-2 fw-bold mb-1">
                                    <CheckCircle size={18} /> Submitted!
                                </div>
                                <p className="mb-2">{applySuccess}</p>
                                <Link to="/candidate/applications" className="btn btn-success btn-sm w-100">
                                    View My Applications
                                </Link>
                            </div>
                        ) : (
                            <form onSubmit={handleApply}>
                                {applyError && <div className="alert alert-danger py-2 small">{applyError}</div>}

                                <div className="mb-3">
                                    <label className="form-label small fw-semibold">
                                        Custom Resume PDF (Optional)
                                    </label>
                                    <input
                                        type="file"
                                        accept=".pdf"
                                        className="form-control form-control-sm"
                                        onChange={(e) => setResumeFile(e.target.files[0])}
                                    />
                                    <div className="form-text small">
                                        Leave blank to automatically use the resume saved in your profile.
                                    </div>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label small fw-semibold">Cover Letter (Optional)</label>
                                    <textarea
                                        rows="4"
                                        className="form-control form-control-sm"
                                        placeholder="Briefly explain why you are a strong fit for this role..."
                                        value={coverLetter}
                                        onChange={(e) => setCoverLetter(e.target.value)}
                                    ></textarea>
                                </div>

                                <button type="submit" className="btn btn-primary w-100" disabled={applying}>
                                    {applying ? 'Submitting Application...' : 'Submit Application'}
                                </button>
                            </form>
                        )}

                        {user && (
                            <div className="mt-3 pt-3 border-top">
                                <button
                                    type="button"
                                    className="btn btn-link btn-sm text-danger p-0 d-inline-flex align-items-center gap-1 text-decoration-none"
                                    onClick={() => setShowReportForm(!showReportForm)}
                                >
                                    <Flag size={13} /> Report this job
                                </button>
                                {reportMessage && (
                                    <div className="alert alert-success py-1 px-2 small mt-2 mb-0">
                                        {reportMessage}
                                    </div>
                                )}
                                {showReportForm && (
                                    <div className="mt-2">
                                        <input
                                            type="text"
                                            className="form-control form-control-sm mb-2"
                                            placeholder="Reason (e.g., Spam, Misleading)"
                                            value={reportReason}
                                            onChange={(e) => setReportReason(e.target.value)}
                                        />
                                        <textarea
                                            rows="2"
                                            className="form-control form-control-sm mb-2"
                                            placeholder="Additional details (optional)"
                                            value={reportDetails}
                                            onChange={(e) => setReportDetails(e.target.value)}
                                        ></textarea>
                                        <button
                                            type="button"
                                            className="btn btn-danger btn-sm w-100"
                                            disabled={!reportReason.trim()}
                                            onClick={async () => {
                                                await api.post('/reports', {
                                                    targetType: 'job',
                                                    targetJobId: id,
                                                    reason: reportReason,
                                                    details: reportDetails,
                                                });
                                                setReportMessage('Report submitted to Admin.');
                                                setShowReportForm(false);
                                                setReportReason('');
                                                setReportDetails('');
                                            }}
                                        >
                                            Submit Report
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default JobDetails;