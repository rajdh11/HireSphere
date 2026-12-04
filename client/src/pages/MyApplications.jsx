import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Briefcase,
    Calendar,
    Video,
    MapPin,
    Clock,
    Bell,
    ExternalLink,
    CheckCheck,
    Download,
} from 'lucide-react';
import api from '../api/axios';

const downloadAuthenticatedFile = async (url, filename) => {
    const res = await api.get(url, { responseType: 'blob' });
    const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
};

const getStatusBadgeClass = (status) => {
    switch (status) {
        case 'Applied':
            return 'bg-secondary';
        case 'Under Review':
            return 'bg-info text-dark';
        case 'Shortlisted':
            return 'bg-primary';
        case 'Interview Scheduled':
            return 'bg-warning text-dark';
        case 'Selected':
            return 'bg-success';
        case 'Rejected':
            return 'bg-danger';
        default:
            return 'bg-secondary';
    }
};

const MyApplications = () => {
    const [applications, setApplications] = useState([]);
    const [interviews, setInterviews] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);

    const fetchDashboardData = async () => {
        try {
            const [appsRes, intRes, notifRes] = await Promise.all([
                api.get('/applications/my-applications'),
                api.get('/interviews'),
                api.get('/notifications'),
            ]);

            setApplications(appsRes.data.applications || []);
            setInterviews(intRes.data.interviews || []);
            setNotifications(notifRes.data.notifications || []);
            setUnreadCount(notifRes.data.unreadCount || 0);
        } catch (err) {
            console.error('Error loading candidate tracker:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const handleMarkAllRead = async () => {
        try {
            await api.patch('/notifications/read-all');
            setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
            setUnreadCount(0);
        } catch (err) {
            console.error(err);
        }
    };

    if (loading) {
        return (
            <div className="container py-5 text-center">
                <div className="spinner-border text-primary" role="status"></div>
            </div>
        );
    }

    return (
        <div className="container py-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h1 className="h3 fw-bold mb-1">Application & Interview Tracker</h1>
                    <p className="text-muted small mb-0">
                        Track your hiring pipeline progress and upcoming interview schedules
                    </p>
                </div>
                <Link to="/jobs" className="btn btn-primary btn-sm">
                    Browse More Jobs
                </Link>
            </div>

            <div className="row g-4">
                {/* Left Column: Submitted Applications */}
                <div className="col-lg-7">
                    <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
                        <Briefcase size={18} className="text-primary" /> Submitted Applications ({applications.length})
                    </h5>

                    {applications.length === 0 ? (
                        <div className="card shadow-sm border-0 p-4 text-center">
                            <h6 className="fw-bold">No applications submitted yet</h6>
                            <p className="text-muted small mb-3">
                                Explore open roles and apply with your saved profile resume.
                            </p>
                            <div>
                                <Link to="/jobs" className="btn btn-outline-primary btn-sm">
                                    Find Jobs
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <div className="d-flex flex-column gap-3">
                            {applications.map((app) => (
                                <div className="card shadow-sm border-0 p-3" key={app._id}>
                                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                                        <div>
                                            <h6 className="fw-bold mb-1">
                                                {app.jobId ? (
                                                    <Link to={`/jobs/${app.jobId._id}`} className="text-decoration-none text-dark">
                                                        {app.jobId.title}
                                                    </Link>
                                                ) : (
                                                    'Job Posting Closed'
                                                )}
                                            </h6>
                                            <div className="text-muted small">
                                                {app.jobId?.companyId?.name || 'Company'} • {app.jobId?.location}
                                            </div>
                                        </div>
                                        <span className={`badge ${getStatusBadgeClass(app.status)}`}>
                                            {app.status}
                                        </span>
                                    </div>

                                    <div className="d-flex justify-content-between align-items-center small text-muted border-top pt-2 mt-2">
                                        <span>Applied on {new Date(app.createdAt).toLocaleDateString()}</span>
                                        <div className="d-flex align-items-center gap-3">
                                            {app.status === 'Selected' && (
                                                <button
                                                    type="button"
                                                    className="btn btn-success btn-sm d-inline-flex align-items-center gap-1"
                                                    onClick={() =>
                                                        downloadAuthenticatedFile(
                                                            `/applications/${app._id}/offer-letter`,
                                                            `Offer-Letter-${app.jobId?.title || 'Role'}.pdf`
                                                        )
                                                    }
                                                >
                                                    <Download size={13} /> Offer Letter PDF
                                                </button>
                                            )}
                                            {app.resumeUrl && (
                                                <a
                                                    href={app.resumeUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="text-decoration-none d-inline-flex align-items-center gap-1"
                                                >
                                                    Submitted Resume <ExternalLink size={13} />
                                                </a>
                                            )}
                                        </div>
                                    </div>

                                    {/* Status History Timeline */}
                                    {app.statusHistory?.length > 0 && (
                                        <div className="bg-light rounded p-2 mt-2 small">
                                            <div className="fw-semibold text-muted mb-1" style={{ fontSize: '0.75rem' }}>
                                                STATUS TIMELINE
                                            </div>
                                            <div className="d-flex flex-wrap gap-2">
                                                {app.statusHistory.map((entry, idx) => (
                                                    <span key={idx} className="badge bg-white text-dark border fw-normal">
                                                        {entry.status} ({new Date(entry.updatedAt).toLocaleDateString()})
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Right Column: Scheduled Interviews & Notifications */}
                <div className="col-lg-5">
                    {/* Scheduled Interviews */}
                    <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
                        <Calendar size={18} className="text-primary" /> My Interviews ({interviews.length})
                    </h5>

                    {interviews.length === 0 ? (
                        <div className="card shadow-sm border-0 p-3 mb-4 text-muted small">
                            No interviews scheduled yet. When a recruiter schedules a round, details will appear here.
                        </div>
                    ) : (
                        <div className="d-flex flex-column gap-3 mb-4">
                            {interviews.map((interview) => (
                                <div className="card shadow-sm border-0 border-start border-primary border-4 p-3" key={interview._id}>
                                    <div className="d-flex justify-content-between align-items-start mb-1">
                                        <span className="badge bg-primary-subtle text-primary">
                                            Round {interview.roundNumber}: {interview.roundName}
                                        </span>
                                        <span className="badge bg-light text-dark border">{interview.status}</span>
                                    </div>

                                    <h6 className="fw-bold mt-1 mb-1">{interview.jobId?.title}</h6>
                                    <div className="text-muted small mb-2">{interview.jobId?.companyId?.name}</div>

                                    <div className="small text-dark d-flex flex-column gap-1">
                                        <div className="d-flex align-items-center gap-2">
                                            <Clock size={14} className="text-muted" />
                                            <span>
                                                {new Date(interview.scheduledAt).toLocaleString()} ({interview.durationMinutes} mins)
                                            </span>
                                        </div>

                                        <div className="d-flex align-items-center gap-2">
                                            {interview.mode === 'Online' ? (
                                                <Video size={14} className="text-muted" />
                                            ) : (
                                                <MapPin size={14} className="text-muted" />
                                            )}
                                            <span>Mode: {interview.mode}</span>
                                        </div>

                                        {interview.meetingLink && (
                                            <a
                                                href={interview.meetingLink}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="btn btn-sm btn-outline-primary mt-2"
                                            >
                                                Join Interview Meeting
                                            </a>
                                        )}

                                        {interview.location && (
                                            <div className="text-muted mt-1">Venue: {interview.location}</div>
                                        )}

                                        {interview.notes && (
                                            <div className="bg-light p-2 rounded mt-2 text-muted">
                                                <strong>Instructions:</strong> {interview.notes}
                                            </div>
                                        )}

                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-secondary mt-2 d-inline-flex align-items-center justify-content-center gap-1"
                                            onClick={() =>
                                                downloadAuthenticatedFile(
                                                    `/interviews/${interview._id}/calendar`,
                                                    `interview-round-${interview.roundNumber}.ics`
                                                )
                                            }
                                        >
                                            <Calendar size={13} /> Add to Calendar (.ics)
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Recent Notifications */}
                    <div className="d-flex justify-content-between align-items-center mb-2">
                        <h5 className="fw-bold mb-0 d-flex align-items-center gap-2">
                            <Bell size={18} className="text-primary" /> Alerts
                            {unreadCount > 0 && <span className="badge bg-danger rounded-pill">{unreadCount}</span>}
                        </h5>
                        {unreadCount > 0 && (
                            <button
                                onClick={handleMarkAllRead}
                                className="btn btn-link btn-sm text-decoration-none p-0 d-flex align-items-center gap-1"
                            >
                                <CheckCheck size={14} /> Mark all read
                            </button>
                        )}
                    </div>

                    <div className="card shadow-sm border-0 p-3">
                        {notifications.length === 0 ? (
                            <p className="text-muted small mb-0">No notifications yet.</p>
                        ) : (
                            <div className="list-group list-group-flush">
                                {notifications.slice(0, 6).map((notif) => (
                                    <div
                                        key={notif._id}
                                        className={`list-group-item px-0 ${!notif.isRead ? 'fw-semibold' : 'text-muted'}`}
                                    >
                                        <div className="small text-dark">{notif.title}</div>
                                        <div className="small text-muted fw-normal">{notif.message}</div>
                                        <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                                            {new Date(notif.createdAt).toLocaleString()}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MyApplications;