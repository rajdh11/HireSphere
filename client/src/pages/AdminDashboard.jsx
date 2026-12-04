import { useEffect, useState } from 'react';
import {
    ShieldCheck,
    Building2,
    CheckCircle,
    XCircle,
    Clock,
    ExternalLink,
    Mail,
    Search,
    Eye,
    RefreshCw,
    Users,
    Briefcase,
    Flag,
    BarChart3,
    Trash2,
} from 'lucide-react';
import api from '../api/axios';

const AdminDashboard = () => {
    const [section, setSection] = useState('companies'); // companies | users | jobs | reports | analytics

    // Companies state
    const [companies, setCompanies] = useState([]);
    const [activeTab, setActiveTab] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCompany, setSelectedCompany] = useState(null);

    // Users, Jobs, Reports, Analytics state
    const [users, setUsers] = useState([]);
    const [userRoleFilter, setUserRoleFilter] = useState('');
    const [userSearch, setUserSearch] = useState('');
    const [jobs, setJobs] = useState([]);
    const [reports, setReports] = useState([]);
    const [analytics, setAnalytics] = useState(null);

    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);
    const [feedback, setFeedback] = useState({ type: '', text: '' });

    const fetchAllAdminData = async () => {
        setLoading(true);
        try {
            const [compRes, usersRes, jobsRes, reportsRes, analyticsRes] = await Promise.all([
                api.get('/admin/companies'),
                api.get('/admin/users'),
                api.get('/admin/jobs'),
                api.get('/admin/reports'),
                api.get('/admin/analytics'),
            ]);

            const sortedCompanies = (compRes.data.companies || []).sort((a, b) => {
                if (a.verificationStatus === 'pending' && b.verificationStatus !== 'pending') return -1;
                if (a.verificationStatus !== 'pending' && b.verificationStatus === 'pending') return 1;
                return new Date(b.createdAt) - new Date(a.createdAt);
            });

            setCompanies(sortedCompanies);
            setUsers(usersRes.data.users || []);
            setJobs(jobsRes.data.jobs || []);
            setReports(reportsRes.data.reports || []);
            setAnalytics(analyticsRes.data.analytics || null);
        } catch (err) {
            setFeedback({
                type: 'danger',
                text: err.response?.data?.message || 'Failed to load admin data',
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAllAdminData();
    }, []);

    const handleVerify = async (companyId, verificationStatus) => {
        setUpdatingId(companyId);
        setFeedback({ type: '', text: '' });
        try {
            const { data } = await api.patch(`/admin/companies/${companyId}/verify`, {
                verificationStatus,
            });
            setCompanies((prev) =>
                prev.map((comp) =>
                    comp._id === companyId ? { ...comp, verificationStatus } : comp
                )
            );
            if (selectedCompany?._id === companyId) {
                setSelectedCompany((prev) => ({ ...prev, verificationStatus }));
            }
            setFeedback({
                type: 'success',
                text: data.message || `Company has been ${verificationStatus}.`,
            });
        } catch (err) {
            setFeedback({
                type: 'danger',
                text: err.response?.data?.message || 'Failed to update company status',
            });
        } finally {
            setUpdatingId(null);
        }
    };

    const handleToggleUserStatus = async (userId, nextIsActive) => {
        setUpdatingId(userId);
        setFeedback({ type: '', text: '' });
        try {
            const { data } = await api.patch(`/admin/users/${userId}/status`, {
                isActive: nextIsActive,
            });
            setUsers((prev) =>
                prev.map((u) => (u._id === userId ? { ...u, isActive: data.user.isActive } : u))
            );
            setFeedback({ type: 'success', text: data.message });
        } catch (err) {
            setFeedback({
                type: 'danger',
                text: err.response?.data?.message || 'Failed to update user status',
            });
        } finally {
            setUpdatingId(null);
        }
    };

    const handleToggleJobStatus = async (jobId, nextStatus) => {
        setUpdatingId(jobId);
        setFeedback({ type: '', text: '' });
        try {
            const { data } = await api.patch(`/admin/jobs/${jobId}/status`, { status: nextStatus });
            setJobs((prev) =>
                prev.map((j) => (j._id === jobId ? { ...j, status: nextStatus } : j))
            );
            setFeedback({ type: 'success', text: data.message });
        } catch (err) {
            setFeedback({
                type: 'danger',
                text: err.response?.data?.message || 'Failed to update job status',
            });
        } finally {
            setUpdatingId(null);
        }
    };

    const handleDeleteJob = async (jobId) => {
        if (!window.confirm('Remove this job posting permanently?')) return;
        setUpdatingId(jobId);
        try {
            const { data } = await api.delete(`/admin/jobs/${jobId}`);
            setJobs((prev) => prev.filter((j) => j._id !== jobId));
            setFeedback({ type: 'success', text: data.message });
        } catch (err) {
            setFeedback({
                type: 'danger',
                text: err.response?.data?.message || 'Failed to remove job',
            });
        } finally {
            setUpdatingId(null);
        }
    };

    const handleUpdateReport = async (reportId, status) => {
        setUpdatingId(reportId);
        try {
            const { data } = await api.patch(`/admin/reports/${reportId}`, { status });
            setReports((prev) =>
                prev.map((r) => (r._id === reportId ? { ...r, status } : r))
            );
            setFeedback({ type: 'success', text: data.message });
        } catch (err) {
            setFeedback({
                type: 'danger',
                text: err.response?.data?.message || 'Failed to update report',
            });
        } finally {
            setUpdatingId(null);
        }
    };

    const pendingCount = companies.filter((c) => c.verificationStatus === 'pending').length;
    const approvedCount = companies.filter((c) => c.verificationStatus === 'approved').length;
    const rejectedCount = companies.filter((c) => c.verificationStatus === 'rejected').length;
    const pendingReportsCount = reports.filter((r) => r.status === 'pending').length;

    const filteredCompanies = companies.filter((company) => {
        const matchesTab = activeTab === 'all' || company.verificationStatus === activeTab;
        const query = searchTerm.toLowerCase();
        const matchesSearch =
            !query ||
            company.name?.toLowerCase().includes(query) ||
            company.industry?.toLowerCase().includes(query) ||
            company.location?.toLowerCase().includes(query) ||
            company.recruiterId?.name?.toLowerCase().includes(query) ||
            company.recruiterId?.email?.toLowerCase().includes(query);
        return matchesTab && matchesSearch;
    });

    const filteredUsers = users.filter((u) => {
        const matchesRole = !userRoleFilter || u.role === userRoleFilter;
        const q = userSearch.toLowerCase();
        const matchesSearch =
            !q || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
        return matchesRole && matchesSearch;
    });

    const renderStatusBadge = (status) => {
        switch (status) {
            case 'approved':
                return (
                    <span className="badge bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center gap-1 px-2 py-1">
                        <CheckCircle size={13} /> Approved
                    </span>
                );
            case 'rejected':
                return (
                    <span className="badge bg-danger-subtle text-danger border border-danger-subtle d-inline-flex align-items-center gap-1 px-2 py-1">
                        <XCircle size={13} /> Rejected
                    </span>
                );
            default:
                return (
                    <span className="badge bg-warning-subtle text-dark border border-warning-subtle d-inline-flex align-items-center gap-1 px-2 py-1">
                        <Clock size={13} /> Pending Approval
                    </span>
                );
        }
    };

    return (
        <div className="container py-4">
            {/* Top Header */}
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
                <div>
                    <h1 className="h3 fw-bold mb-1 d-flex align-items-center gap-2">
                        <ShieldCheck className="text-primary" size={28} />
                        <span>Admin Control &amp; Moderation Panel</span>
                    </h1>
                    <p className="text-muted small mb-0">
                        Manage companies, user accounts, job postings, reports, and platform analytics
                    </p>
                </div>

                <button
                    onClick={fetchAllAdminData}
                    className="btn btn-outline-primary btn-sm d-flex align-items-center gap-1"
                    disabled={loading}
                >
                    <RefreshCw size={15} />
                    <span>Refresh All</span>
                </button>
            </div>

            {feedback.text && (
                <div className={`alert alert-${feedback.type} alert-dismissible fade show py-2 small`} role="alert">
                    {feedback.text}
                    <button
                        type="button"
                        className="btn-close btn-sm"
                        onClick={() => setFeedback({ type: '', text: '' })}
                    ></button>
                </div>
            )}

            {/* Top Section Navigation */}
            <ul className="nav nav-tabs mb-4">
                <li className="nav-item">
                    <button
                        className={`nav-link d-flex align-items-center gap-1 ${section === 'companies' ? 'active fw-semibold' : ''}`}
                        onClick={() => setSection('companies')}
                    >
                        <Building2 size={15} />
                        <span>Companies ({pendingCount} pending)</span>
                    </button>
                </li>
                <li className="nav-item">
                    <button
                        className={`nav-link d-flex align-items-center gap-1 ${section === 'users' ? 'active fw-semibold' : ''}`}
                        onClick={() => setSection('users')}
                    >
                        <Users size={15} />
                        <span>Users ({users.length})</span>
                    </button>
                </li>
                <li className="nav-item">
                    <button
                        className={`nav-link d-flex align-items-center gap-1 ${section === 'jobs' ? 'active fw-semibold' : ''}`}
                        onClick={() => setSection('jobs')}
                    >
                        <Briefcase size={15} />
                        <span>Jobs ({jobs.length})</span>
                    </button>
                </li>
                <li className="nav-item">
                    <button
                        className={`nav-link d-flex align-items-center gap-1 ${section === 'reports' ? 'active fw-semibold' : ''}`}
                        onClick={() => setSection('reports')}
                    >
                        <Flag size={15} />
                        <span>Reports ({pendingReportsCount} open)</span>
                    </button>
                </li>
                <li className="nav-item">
                    <button
                        className={`nav-link d-flex align-items-center gap-1 ${section === 'analytics' ? 'active fw-semibold' : ''}`}
                        onClick={() => setSection('analytics')}
                    >
                        <BarChart3 size={15} />
                        <span>Platform Analytics</span>
                    </button>
                </li>
            </ul>

            {/* SECTION 1: COMPANIES */}
            {section === 'companies' && (
                <>
                    <div className="row g-3 mb-4">
                        <div className="col-sm-6 col-lg-3">
                            <div className="card shadow-sm border-0 border-start border-warning border-4 p-3">
                                <div className="text-muted small fw-semibold">Awaiting Approval</div>
                                <div className="h3 fw-bold text-warning mb-0">{pendingCount}</div>
                            </div>
                        </div>
                        <div className="col-sm-6 col-lg-3">
                            <div className="card shadow-sm border-0 border-start border-success border-4 p-3">
                                <div className="text-muted small fw-semibold">Approved Companies</div>
                                <div className="h3 fw-bold text-success mb-0">{approvedCount}</div>
                            </div>
                        </div>
                        <div className="col-sm-6 col-lg-3">
                            <div className="card shadow-sm border-0 border-start border-danger border-4 p-3">
                                <div className="text-muted small fw-semibold">Rejected</div>
                                <div className="h3 fw-bold text-danger mb-0">{rejectedCount}</div>
                            </div>
                        </div>
                        <div className="col-sm-6 col-lg-3">
                            <div className="card shadow-sm border-0 border-start border-primary border-4 p-3">
                                <div className="text-muted small fw-semibold">Total Registered</div>
                                <div className="h3 fw-bold text-dark mb-0">{companies.length}</div>
                            </div>
                        </div>
                    </div>

                    <div className="card shadow-sm border-0 p-3 mb-4">
                        <div className="row g-3 align-items-center">
                            <div className="col-lg-7">
                                <ul className="nav nav-pills gap-2">
                                    {['all', 'pending', 'approved', 'rejected'].map((tab) => (
                                        <li className="nav-item" key={tab}>
                                            <button
                                                className={`nav-link btn-sm text-capitalize ${
                                                    activeTab === tab ? 'active' : 'bg-light text-dark'
                                                }`}
                                                onClick={() => setActiveTab(tab)}
                                            >
                                                {tab}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="col-lg-5">
                                <div className="input-group input-group-sm">
                                    <span className="input-group-text bg-white">
                                        <Search size={15} className="text-muted" />
                                    </span>
                                    <input
                                        type="text"
                                        className="form-control"
                                        placeholder="Search company, industry, location, or recruiter..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="card shadow-sm border-0 overflow-hidden">
                        {loading ? (
                            <div className="text-center py-5">
                                <div className="spinner-border text-primary" role="status"></div>
                            </div>
                        ) : filteredCompanies.length === 0 ? (
                            <div className="text-center py-5 text-muted">
                                <Building2 size={36} className="mb-2 opacity-50" />
                                <p className="mb-0">No companies found matching the current filter.</p>
                            </div>
                        ) : (
                            <div className="table-responsive">
                                <table className="table table-hover align-middle mb-0">
                                    <thead className="table-light small text-uppercase text-muted">
                                        <tr>
                                            <th>Company</th>
                                            <th>Industry &amp; Location</th>
                                            <th>Recruiter</th>
                                            <th>Registered</th>
                                            <th>Status</th>
                                            <th className="text-end">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredCompanies.map((company) => (
                                            <tr key={company._id}>
                                                <td style={{ maxWidth: '240px' }}>
                                                    <div className="fw-bold text-dark">{company.name}</div>
                                                    <div className="text-muted small text-truncate">{company.description}</div>
                                                    {company.website && (
                                                        <a
                                                            href={company.website}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="small text-decoration-none d-inline-flex align-items-center gap-1 mt-1"
                                                        >
                                                            <span>Website</span>
                                                            <ExternalLink size={12} />
                                                        </a>
                                                    )}
                                                </td>
                                                <td className="small">
                                                    <div className="fw-semibold">{company.industry}</div>
                                                    <div className="text-muted">{company.location}</div>
                                                </td>
                                                <td className="small">
                                                    <div className="fw-semibold">{company.recruiterId?.name || 'Recruiter'}</div>
                                                    {company.recruiterId?.email && (
                                                        <div className="text-muted d-flex align-items-center gap-1">
                                                            <Mail size={12} />
                                                            <span>{company.recruiterId.email}</span>
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="small text-muted">
                                                    {new Date(company.createdAt).toLocaleDateString()}
                                                </td>
                                                <td>{renderStatusBadge(company.verificationStatus)}</td>
                                                <td className="text-end">
                                                    <div className="d-inline-flex gap-2">
                                                        <button
                                                            type="button"
                                                            className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
                                                            onClick={() => setSelectedCompany(company)}
                                                        >
                                                            <Eye size={14} />
                                                            <span>Review</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="btn btn-success btn-sm"
                                                            disabled={
                                                                updatingId === company._id ||
                                                                company.verificationStatus === 'approved'
                                                            }
                                                            onClick={() => handleVerify(company._id, 'approved')}
                                                        >
                                                            Approve
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="btn btn-outline-danger btn-sm"
                                                            disabled={
                                                                updatingId === company._id ||
                                                                company.verificationStatus === 'rejected'
                                                            }
                                                            onClick={() => handleVerify(company._id, 'rejected')}
                                                        >
                                                            Reject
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
                </>
            )}

            {/* SECTION 2: USERS */}
            {section === 'users' && (
                <div className="card shadow-sm border-0 p-3">
                    <div className="row g-2 mb-3">
                        <div className="col-md-4">
                            <select
                                className="form-select form-select-sm"
                                value={userRoleFilter}
                                onChange={(e) => setUserRoleFilter(e.target.value)}
                            >
                                <option value="">All Roles</option>
                                <option value="candidate">Candidates</option>
                                <option value="recruiter">Recruiters</option>
                                <option value="admin">Admins</option>
                            </select>
                        </div>
                        <div className="col-md-8">
                            <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Search users by name or email..."
                                value={userSearch}
                                onChange={(e) => setUserSearch(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-light small text-uppercase text-muted">
                                <tr>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Status</th>
                                    <th>Joined</th>
                                    <th className="text-end">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredUsers.map((u) => (
                                    <tr key={u._id}>
                                        <td className="fw-semibold">{u.name}</td>
                                        <td className="small text-muted">{u.email}</td>
                                        <td>
                                            <span className="badge bg-light text-dark border text-uppercase">
                                                {u.role}
                                            </span>
                                        </td>
                                        <td>
                                            {u.isActive ? (
                                                <span className="badge bg-success-subtle text-success">Active</span>
                                            ) : (
                                                <span className="badge bg-danger-subtle text-danger">Suspended</span>
                                            )}
                                        </td>
                                        <td className="small text-muted">
                                            {new Date(u.createdAt).toLocaleDateString()}
                                        </td>
                                        <td className="text-end">
                                            <button
                                                type="button"
                                                className={`btn btn-sm ${
                                                    u.isActive ? 'btn-outline-danger' : 'btn-outline-success'
                                                }`}
                                                disabled={updatingId === u._id || u.role === 'admin'}
                                                onClick={() => handleToggleUserStatus(u._id, !u.isActive)}
                                            >
                                                {u.isActive ? 'Suspend' : 'Activate'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* SECTION 3: JOBS MODERATION */}
            {section === 'jobs' && (
                <div className="card shadow-sm border-0 overflow-hidden">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-light small text-uppercase text-muted">
                                <tr>
                                    <th>Job Title</th>
                                    <th>Company</th>
                                    <th>Location &amp; Type</th>
                                    <th>Applicants</th>
                                    <th>Status</th>
                                    <th className="text-end">Moderation</th>
                                </tr>
                            </thead>
                            <tbody>
                                {jobs.map((job) => (
                                    <tr key={job._id}>
                                        <td className="fw-semibold">{job.title}</td>
                                        <td className="small">{job.companyId?.name || 'N/A'}</td>
                                        <td className="small text-muted">
                                            {job.location} • {job.jobType}
                                        </td>
                                        <td className="small fw-semibold">{job.applicantsCount}</td>
                                        <td>
                                            <span
                                                className={`badge ${
                                                    job.status === 'open'
                                                        ? 'bg-success-subtle text-success'
                                                        : 'bg-secondary-subtle text-secondary'
                                                }`}
                                            >
                                                {job.status}
                                            </span>
                                        </td>
                                        <td className="text-end">
                                            <div className="d-inline-flex gap-2">
                                                <button
                                                    type="button"
                                                    className="btn btn-outline-secondary btn-sm"
                                                    disabled={updatingId === job._id}
                                                    onClick={() =>
                                                        handleToggleJobStatus(
                                                            job._id,
                                                            job.status === 'open' ? 'closed' : 'open'
                                                        )
                                                    }
                                                >
                                                    {job.status === 'open' ? 'Close' : 'Reopen'}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
                                                    disabled={updatingId === job._id}
                                                    onClick={() => handleDeleteJob(job._id)}
                                                >
                                                    <Trash2 size={14} />
                                                    <span>Remove</span>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* SECTION 4: REPORTS */}
            {section === 'reports' && (
                <div className="card shadow-sm border-0 overflow-hidden">
                    {reports.length === 0 ? (
                        <div className="text-center py-5 text-muted">
                            <Flag size={32} className="mb-2 opacity-50" />
                            <p className="mb-0">No reports submitted yet.</p>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0">
                                <thead className="table-light small text-uppercase text-muted">
                                    <tr>
                                        <th>Target</th>
                                        <th>Reason &amp; Details</th>
                                        <th>Reporter</th>
                                        <th>Status</th>
                                        <th className="text-end">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {reports.map((rep) => (
                                        <tr key={rep._id}>
                                            <td className="small">
                                                <span className="badge bg-light text-dark border text-uppercase me-1">
                                                    {rep.targetType}
                                                </span>
                                                <span className="fw-semibold">
                                                    {rep.targetType === 'job'
                                                        ? rep.targetJobId?.title || 'Deleted Job'
                                                        : rep.targetUserId?.email || 'User'}
                                                </span>
                                            </td>
                                            <td className="small">
                                                <div className="fw-semibold">{rep.reason}</div>
                                                {rep.details && <div className="text-muted">{rep.details}</div>}
                                            </td>
                                            <td className="small text-muted">{rep.reporterId?.email}</td>
                                            <td>
                                                <span className="badge bg-warning-subtle text-dark text-capitalize">
                                                    {rep.status}
                                                </span>
                                            </td>
                                            <td className="text-end">
                                                <div className="d-inline-flex gap-1">
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-primary btn-sm"
                                                        disabled={updatingId === rep._id}
                                                        onClick={() => handleUpdateReport(rep._id, 'reviewed')}
                                                    >
                                                        Reviewed
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-success btn-sm"
                                                        disabled={updatingId === rep._id}
                                                        onClick={() => handleUpdateReport(rep._id, 'resolved')}
                                                    >
                                                        Resolve
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-secondary btn-sm"
                                                        disabled={updatingId === rep._id}
                                                        onClick={() => handleUpdateReport(rep._id, 'dismissed')}
                                                    >
                                                        Dismiss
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
            )}

            {/* SECTION 5: PLATFORM ANALYTICS */}
            {section === 'analytics' && analytics && (
                <div className="row g-4">
                    <div className="col-md-4">
                        <div className="card shadow-sm border-0 p-3 h-100">
                            <h6 className="fw-bold mb-3">Users by Role</h6>
                            {analytics.usersByRole.map((item) => (
                                <div key={item._id} className="d-flex justify-content-between py-1 border-bottom small">
                                    <span className="text-capitalize">{item._id}</span>
                                    <span className="fw-bold">{item.count}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="col-md-4">
                        <div className="card shadow-sm border-0 p-3 h-100">
                            <h6 className="fw-bold mb-3">Hiring Funnel ({analytics.totalApplications} Apps)</h6>
                            {analytics.applicationsByStage.map((stage) => (
                                <div key={stage._id} className="d-flex justify-content-between py-1 border-bottom small">
                                    <span>{stage._id}</span>
                                    <span className="fw-bold">{stage.count}</span>
                                </div>
                            ))}
                            <div className="mt-3 small text-success fw-semibold">
                                Overall Selection Rate: {analytics.selectionRate}%
                            </div>
                        </div>
                    </div>

                    <div className="col-md-4">
                        <div className="card shadow-sm border-0 p-3 h-100">
                            <h6 className="fw-bold mb-3">Top Jobs by Applicants</h6>
                            {analytics.topJobs.map((job) => (
                                <div key={job._id} className="d-flex justify-content-between py-1 border-bottom small">
                                    <span className="text-truncate me-2">{job.title}</span>
                                    <span className="badge bg-primary">{job.applicantsCount}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Company Review Modal */}
            {selectedCompany && (
                <div
                    className="modal fade show d-block"
                    tabIndex="-1"
                    style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
                    onClick={() => setSelectedCompany(null)}
                >
                    <div
                        className="modal-dialog modal-dialog-centered modal-lg"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-content border-0 shadow">
                            <div className="modal-header">
                                <div>
                                    <h5 className="modal-title fw-bold mb-0">{selectedCompany.name}</h5>
                                    <span className="text-muted small">
                                        {selectedCompany.industry} • {selectedCompany.location}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setSelectedCompany(null)}
                                ></button>
                            </div>
                            <div className="modal-body">
                                <div className="d-flex justify-content-between align-items-center bg-light rounded p-3 mb-3">
                                    <div className="small">
                                        <div className="text-muted">Submitted By</div>
                                        <div className="fw-semibold">
                                            {selectedCompany.recruiterId?.name} ({selectedCompany.recruiterId?.email})
                                        </div>
                                    </div>
                                    <div>{renderStatusBadge(selectedCompany.verificationStatus)}</div>
                                </div>
                                <h6 className="fw-bold small text-uppercase text-muted">About Organization</h6>
                                <p className="small text-dark mb-3" style={{ whiteSpace: 'pre-line' }}>
                                    {selectedCompany.description}
                                </p>
                                {selectedCompany.website && (
                                    <div className="small">
                                        <strong>Official Website: </strong>
                                        <a href={selectedCompany.website} target="_blank" rel="noreferrer">
                                            {selectedCompany.website}
                                        </a>
                                    </div>
                                )}
                            </div>
                            <div className="modal-footer justify-content-between">
                                <button
                                    type="button"
                                    className="btn btn-light btn-sm"
                                    onClick={() => setSelectedCompany(null)}
                                >
                                    Close
                                </button>
                                <div className="d-flex gap-2">
                                    <button
                                        type="button"
                                        className="btn btn-outline-danger btn-sm"
                                        disabled={
                                            updatingId === selectedCompany._id ||
                                            selectedCompany.verificationStatus === 'rejected'
                                        }
                                        onClick={() => handleVerify(selectedCompany._id, 'rejected')}
                                    >
                                        Reject Company
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-success btn-sm"
                                        disabled={
                                            updatingId === selectedCompany._id ||
                                            selectedCompany.verificationStatus === 'approved'
                                        }
                                        onClick={() => handleVerify(selectedCompany._id, 'approved')}
                                    >
                                        Approve Company
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;
