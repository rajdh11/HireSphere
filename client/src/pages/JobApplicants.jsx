import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    ExternalLink,
    Calendar,
    Award,
    MessageSquare,
    CheckCircle,
} from 'lucide-react';
import api from '../api/axios';

const STAGES = [
    'Applied',
    'Under Review',
    'Shortlisted',
    'Interview Scheduled',
    'Selected',
    'Rejected',
];

const JobApplicants = () => {
    const { jobId } = useParams();

    const [job, setJob] = useState(null);
    const [applications, setApplications] = useState([]);
    const [interviews, setInterviews] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filters
    const [statusFilter, setStatusFilter] = useState('');
    const [skillFilter, setSkillFilter] = useState('');

    // Per-applicant UI state
    const [noteInputs, setNoteInputs] = useState({});
    const [activeScheduleAppId, setActiveScheduleAppId] = useState(null);
    const [scheduleForm, setScheduleForm] = useState({
        roundName: 'Technical Round 1',
        scheduledAt: '',
        durationMinutes: 45,
        mode: 'Online',
        meetingLink: '',
        notes: '',
    });

    const [activeScorecardIntId, setActiveScorecardIntId] = useState(null);
    const [scoreForm, setScoreForm] = useState({
        technicalScore: 4,
        communicationScore: 4,
        problemSolvingScore: 4,
        culturalFitScore: 4,
        strengths: '',
        weaknesses: '',
        recommendation: 'Hire',
    });

    const [banner, setBanner] = useState('');

    const fetchData = async () => {
        setLoading(true);
        try {
            const params = {};
            if (statusFilter) params.status = statusFilter;
            if (skillFilter) params.skill = skillFilter;

            const [jobRes, appsRes, intRes] = await Promise.all([
                api.get(`/jobs/${jobId}`),
                api.get(`/applications/job/${jobId}`, { params }),
                api.get('/interviews'),
            ]);

            setJob(jobRes.data.job);
            setApplications(appsRes.data.applications || []);
            setInterviews(intRes.data.interviews || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [jobId, statusFilter]);

    const handleSkillSearch = (e) => {
        e.preventDefault();
        fetchData();
    };

    const handleStatusChange = async (appId, newStatus) => {
        try {
            const note = noteInputs[appId] || '';
            await api.patch(`/applications/${appId}/status`, { status: newStatus, note });
            setNoteInputs({ ...noteInputs, [appId]: '' });
            setBanner(`Updated applicant stage to '${newStatus}'.`);
            fetchData();
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to update status');
        }
    };

    const handleAddNoteOnly = async (appId) => {
        const note = noteInputs[appId];
        if (!note || !note.trim()) return;
        try {
            await api.patch(`/applications/${appId}/status`, { note });
            setNoteInputs({ ...noteInputs, [appId]: '' });
            setBanner('Internal recruiter note saved.');
            fetchData();
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to add note');
        }
    };

    const handleScheduleInterview = async (e, applicationId) => {
        e.preventDefault();
        try {
            await api.post('/interviews', {
                applicationId,
                ...scheduleForm,
            });
            setActiveScheduleAppId(null);
            setScheduleForm({
                roundName: 'Technical Round 1',
                scheduledAt: '',
                durationMinutes: 45,
                mode: 'Online',
                meetingLink: '',
                notes: '',
            });
            setBanner('Interview scheduled and candidate notified!');
            fetchData();
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to schedule interview');
        }
    };

    const handleSubmitScorecard = async (e, interviewId) => {
        e.preventDefault();
        try {
            await api.patch(`/interviews/${interviewId}/scorecard`, {
                technicalScore: Number(scoreForm.technicalScore),
                communicationScore: Number(scoreForm.communicationScore),
                problemSolvingScore: Number(scoreForm.problemSolvingScore),
                culturalFitScore: Number(scoreForm.culturalFitScore),
                strengths: scoreForm.strengths,
                weaknesses: scoreForm.weaknesses,
                recommendation: scoreForm.recommendation,
            });
            setActiveScorecardIntId(null);
            setBanner('Evaluation scorecard submitted!');
            fetchData();
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to submit scorecard');
        }
    };

    return (
        <div className="container py-4">
            <Link
                to="/recruiter/dashboard"
                className="btn btn-link text-decoration-none ps-0 mb-2 d-inline-flex align-items-center gap-1"
            >
                <ArrowLeft size={16} /> Back to Dashboard
            </Link>

            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
                <div>
                    <h1 className="h3 fw-bold mb-1">
                        Applicants: {job?.title || 'Job Pipeline'}
                    </h1>
                    <p className="text-muted small mb-0">
                        Review resumes, advance hiring stages, schedule rounds, and evaluate candidates
                    </p>
                </div>
            </div>

            {banner && (
                <div className="alert alert-success py-2 small d-flex align-items-center gap-2">
                    <CheckCircle size={16} />
                    <span>{banner}</span>
                </div>
            )}

            {/* Filter Bar */}
            <div className="card shadow-sm border-0 p-3 mb-4">
                <div className="row g-2 align-items-end">
                    <div className="col-md-4">
                        <label className="form-label small fw-semibold mb-1">Filter by Stage</label>
                        <select
                            className="form-select form-select-sm"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                        >
                            <option value="">All Stages</option>
                            {STAGES.map((stage) => (
                                <option key={stage} value={stage}>
                                    {stage}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="col-md-5">
                        <form onSubmit={handleSkillSearch} className="d-flex gap-2">
                            <div className="flex-grow-1">
                                <label className="form-label small fw-semibold mb-1">Filter by Skill</label>
                                <input
                                    type="text"
                                    className="form-control form-control-sm"
                                    placeholder="e.g. React, Node.js"
                                    value={skillFilter}
                                    onChange={(e) => setSkillFilter(e.target.value)}
                                />
                            </div>
                            <div className="align-self-end">
                                <button type="submit" className="btn btn-primary btn-sm">
                                    Filter
                                </button>
                            </div>
                        </form>
                    </div>

                    <div className="col-md-3 text-md-end">
                        <span className="small text-muted">
                            Showing <strong>{applications.length}</strong> candidate(s)
                        </span>
                    </div>
                </div>
            </div>

            {/* Applicants List */}
            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status"></div>
                </div>
            ) : applications.length === 0 ? (
                <div className="card shadow-sm border-0 p-5 text-center">
                    <h5 className="fw-bold">No applicants match your filter</h5>
                    <p className="text-muted small mb-0">
                        Clear your filters or check back once candidates apply to this role.
                    </p>
                </div>
            ) : (
                <div className="d-flex flex-column gap-4">
                    {applications.map((app) => {
                        const appInterviews = interviews.filter(
                            (i) => i.applicationId === app._id
                        );

                        return (
                            <div className="card shadow-sm border-0 p-4" key={app._id}>
                                <div className="row g-3">
                                    {/* Left: Candidate Profile & Resume */}
                                    <div className="col-lg-7">
                                        <div className="d-flex justify-content-between align-items-start mb-1">
                                            <div>
                                                <h5 className="fw-bold mb-0">{app.candidateId?.name}</h5>
                                                <div className="text-muted small">{app.candidateId?.email}</div>
                                            </div>
                                            <a
                                                href={app.resumeUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1"
                                            >
                                                <span>View Resume PDF</span>
                                                <ExternalLink size={14} />
                                            </a>
                                        </div>

                                        {app.candidateProfileId?.headline && (
                                            <p className="small fw-semibold text-secondary mt-2 mb-1">
                                                {app.candidateProfileId.headline}
                                            </p>
                                        )}

                                        <div className="d-flex flex-wrap gap-1 my-2">
                                            {app.candidateProfileId?.skills?.map((s, i) => (
                                                <span key={i} className="badge bg-light text-dark border fw-normal">
                                                    {s}
                                                </span>
                                            ))}
                                        </div>

                                        {app.coverLetter && (
                                            <div className="bg-light rounded p-2 small text-secondary mt-2">
                                                <strong>Cover Letter:</strong> {app.coverLetter}
                                            </div>
                                        )}

                                        {/* Internal Recruiter Notes */}
                                        {app.recruiterNotes?.length > 0 && (
                                            <div className="mt-3">
                                                <div className="small fw-semibold text-muted mb-1 d-flex align-items-center gap-1">
                                                    <MessageSquare size={13} /> Internal Notes
                                                </div>
                                                {app.recruiterNotes.map((n, idx) => (
                                                    <div key={idx} className="small bg-warning-subtle rounded px-2 py-1 mb-1">
                                                        {n.note}{' '}
                                                        <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                                                            ({new Date(n.createdAt).toLocaleDateString()})
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {/* Right: Stage Controls & Interview Actions */}
                                    <div className="col-lg-5 border-start-lg">
                                        <label className="form-label small fw-semibold mb-1">Hiring Stage</label>
                                        <select
                                            className="form-select form-select-sm mb-2"
                                            value={app.status}
                                            onChange={(e) => handleStatusChange(app._id, e.target.value)}
                                        >
                                            {STAGES.map((stage) => (
                                                <option key={stage} value={stage}>
                                                    {stage}
                                                </option>
                                            ))}
                                        </select>

                                        {/* Add Internal Note */}
                                        <div className="input-group input-group-sm mb-3">
                                            <input
                                                type="text"
                                                className="form-control"
                                                placeholder="Add private evaluation note..."
                                                value={noteInputs[app._id] || ''}
                                                onChange={(e) =>
                                                    setNoteInputs({ ...noteInputs, [app._id]: e.target.value })
                                                }
                                            />
                                            <button
                                                type="button"
                                                className="btn btn-outline-secondary"
                                                onClick={() => handleAddNoteOnly(app._id)}
                                            >
                                                Save Note
                                            </button>
                                        </div>

                                        {/* Schedule Interview Button */}
                                        <button
                                            type="button"
                                            className="btn btn-dark btn-sm w-100 d-flex align-items-center justify-content-center gap-1"
                                            onClick={() =>
                                                setActiveScheduleAppId(
                                                    activeScheduleAppId === app._id ? null : app._id
                                                )
                                            }
                                        >
                                            <Calendar size={14} />
                                            <span>
                                                {activeScheduleAppId === app._id
                                                    ? 'Close Scheduler'
                                                    : 'Schedule Interview Round'}
                                            </span>
                                        </button>
                                    </div>
                                </div>

                                {/* Inline Interview Scheduler Form */}
                                {activeScheduleAppId === app._id && (
                                    <form
                                        onSubmit={(e) => handleScheduleInterview(e, app._id)}
                                        className="bg-light rounded p-3 mt-3 border"
                                    >
                                        <h6 className="fw-bold small mb-2">Schedule New Interview Round</h6>
                                        <div className="row g-2 mb-2">
                                            <div className="col-md-4">
                                                <input
                                                    type="text"
                                                    className="form-control form-control-sm"
                                                    placeholder="Round Name (e.g. Technical Round 1)"
                                                    value={scheduleForm.roundName}
                                                    onChange={(e) =>
                                                        setScheduleForm({ ...scheduleForm, roundName: e.target.value })
                                                    }
                                                    required
                                                />
                                            </div>
                                            <div className="col-md-4">
                                                <input
                                                    type="datetime-local"
                                                    className="form-control form-control-sm"
                                                    value={scheduleForm.scheduledAt}
                                                    onChange={(e) =>
                                                        setScheduleForm({ ...scheduleForm, scheduledAt: e.target.value })
                                                    }
                                                    required
                                                />
                                            </div>
                                            <div className="col-md-4">
                                                <select
                                                    className="form-select form-select-sm"
                                                    value={scheduleForm.mode}
                                                    onChange={(e) =>
                                                        setScheduleForm({ ...scheduleForm, mode: e.target.value })
                                                    }
                                                >
                                                    <option value="Online">Online</option>
                                                    <option value="In-Person">In-Person</option>
                                                    <option value="Phone">Phone</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div className="row g-2 mb-2">
                                            <div className="col-md-6">
                                                <input
                                                    type="text"
                                                    className="form-control form-control-sm"
                                                    placeholder="Meeting Link (Zoom / Google Meet)"
                                                    value={scheduleForm.meetingLink}
                                                    onChange={(e) =>
                                                        setScheduleForm({ ...scheduleForm, meetingLink: e.target.value })
                                                    }
                                                />
                                            </div>
                                            <div className="col-md-6">
                                                <input
                                                    type="text"
                                                    className="form-control form-control-sm"
                                                    placeholder="Instructions or topics for candidate"
                                                    value={scheduleForm.notes}
                                                    onChange={(e) =>
                                                        setScheduleForm({ ...scheduleForm, notes: e.target.value })
                                                    }
                                                />
                                            </div>
                                        </div>

                                        <button type="submit" className="btn btn-primary btn-sm">
                                            Confirm & Notify Candidate
                                        </button>
                                    </form>
                                )}

                                {/* Scheduled Interview Rounds & Scorecards for this Applicant */}
                                {appInterviews.length > 0 && (
                                    <div className="border-top pt-3 mt-3">
                                        <div className="small fw-bold text-muted mb-2">
                                            INTERVIEW ROUNDS & SCORECARDS
                                        </div>
                                        <div className="row g-2">
                                            {appInterviews.map((intv) => (
                                                <div className="col-md-6" key={intv._id}>
                                                    <div className="border rounded p-2 small bg-white">
                                                        <div className="d-flex justify-content-between align-items-center mb-1">
                                                            <strong>
                                                                Round {intv.roundNumber}: {intv.roundName}
                                                            </strong>
                                                            <span className="badge bg-secondary">{intv.status}</span>
                                                        </div>
                                                        <div className="text-muted mb-2">
                                                            {new Date(intv.scheduledAt).toLocaleString()} • {intv.mode}
                                                        </div>

                                                        {intv.scorecard?.recommendation ? (
                                                            <div className="bg-success-subtle text-dark p-2 rounded">
                                                                <div className="fw-bold d-flex align-items-center gap-1">
                                                                    <Award size={14} className="text-success" />
                                                                    <span>
                                                                        {intv.scorecard.recommendation} ({intv.scorecard.overallRating}/5)
                                                                    </span>
                                                                </div>
                                                                {intv.scorecard.strengths && (
                                                                    <div className="mt-1">Strengths: {intv.scorecard.strengths}</div>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-outline-success btn-sm"
                                                                    onClick={() =>
                                                                        setActiveScorecardIntId(
                                                                            activeScorecardIntId === intv._id ? null : intv._id
                                                                        )
                                                                    }
                                                                >
                                                                    {activeScorecardIntId === intv._id
                                                                        ? 'Cancel Scorecard'
                                                                        : 'Submit Evaluation Scorecard'}
                                                                </button>

                                                                {activeScorecardIntId === intv._id && (
                                                                    <form
                                                                        onSubmit={(e) => handleSubmitScorecard(e, intv._id)}
                                                                        className="bg-light p-2 rounded mt-2 border"
                                                                    >
                                                                        <div className="row g-2 mb-2">
                                                                            <div className="col-6">
                                                                                <label className="form-label mb-0">Tech (1-5)</label>
                                                                                <input
                                                                                    type="number"
                                                                                    min="1"
                                                                                    max="5"
                                                                                    className="form-control form-control-sm"
                                                                                    value={scoreForm.technicalScore}
                                                                                    onChange={(e) =>
                                                                                        setScoreForm({
                                                                                            ...scoreForm,
                                                                                            technicalScore: e.target.value,
                                                                                        })
                                                                                    }
                                                                                />
                                                                            </div>
                                                                            <div className="col-6">
                                                                                <label className="form-label mb-0">Comm (1-5)</label>
                                                                                <input
                                                                                    type="number"
                                                                                    min="1"
                                                                                    max="5"
                                                                                    className="form-control form-control-sm"
                                                                                    value={scoreForm.communicationScore}
                                                                                    onChange={(e) =>
                                                                                        setScoreForm({
                                                                                            ...scoreForm,
                                                                                            communicationScore: e.target.value,
                                                                                        })
                                                                                    }
                                                                                />
                                                                            </div>
                                                                            <div className="col-6">
                                                                                <label className="form-label mb-0">Problem Solving</label>
                                                                                <input
                                                                                    type="number"
                                                                                    min="1"
                                                                                    max="5"
                                                                                    className="form-control form-control-sm"
                                                                                    value={scoreForm.problemSolvingScore}
                                                                                    onChange={(e) =>
                                                                                        setScoreForm({
                                                                                            ...scoreForm,
                                                                                            problemSolvingScore: e.target.value,
                                                                                        })
                                                                                    }
                                                                                />
                                                                            </div>
                                                                            <div className="col-6">
                                                                                <label className="form-label mb-0">Cultural Fit</label>
                                                                                <input
                                                                                    type="number"
                                                                                    min="1"
                                                                                    max="5"
                                                                                    className="form-control form-control-sm"
                                                                                    value={scoreForm.culturalFitScore}
                                                                                    onChange={(e) =>
                                                                                        setScoreForm({
                                                                                            ...scoreForm,
                                                                                            culturalFitScore: e.target.value,
                                                                                        })
                                                                                    }
                                                                                />
                                                                            </div>
                                                                        </div>

                                                                        <input
                                                                            type="text"
                                                                            className="form-control form-control-sm mb-2"
                                                                            placeholder="Key strengths"
                                                                            value={scoreForm.strengths}
                                                                            onChange={(e) =>
                                                                                setScoreForm({ ...scoreForm, strengths: e.target.value })
                                                                            }
                                                                        />

                                                                        <select
                                                                            className="form-select form-select-sm mb-2"
                                                                            value={scoreForm.recommendation}
                                                                            onChange={(e) =>
                                                                                setScoreForm({
                                                                                    ...scoreForm,
                                                                                    recommendation: e.target.value,
                                                                                })
                                                                            }
                                                                        >
                                                                            <option value="Strong Hire">Strong Hire</option>
                                                                            <option value="Hire">Hire</option>
                                                                            <option value="Hold">Hold</option>
                                                                            <option value="No Hire">No Hire</option>
                                                                        </select>

                                                                        <button type="submit" className="btn btn-success btn-sm w-100">
                                                                            Save Scorecard
                                                                        </button>
                                                                    </form>
                                                                )}
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default JobApplicants;