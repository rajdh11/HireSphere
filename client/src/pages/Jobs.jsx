import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Briefcase, Bookmark, Calendar, Building2 } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const Jobs = () => {
    const { user } = useAuth();

    const [jobs, setJobs] = useState([]);
    const [savedJobIds, setSavedJobIds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Filters & Pagination
    const [filters, setFilters] = useState({
        keyword: '',
        location: '',
        jobType: '',
        minSalary: '',
    });
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalJobs, setTotalJobs] = useState(0);

    const fetchJobs = async (currentPage = page, currentFilters = filters) => {
        setLoading(true);
        setError('');
        try {
            const params = { page: currentPage, limit: 6 };
            if (currentFilters.keyword) params.keyword = currentFilters.keyword;
            if (currentFilters.location) params.location = currentFilters.location;
            if (currentFilters.jobType) params.jobType = currentFilters.jobType;
            if (currentFilters.minSalary) params.minSalary = currentFilters.minSalary;

            const { data } = await api.get('/jobs', { params });
            setJobs(data.jobs);
            setTotalPages(data.totalPages || 1);
            setTotalJobs(data.totalJobs || 0);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to load jobs');
        } finally {
            setLoading(false);
        }
    };

    const fetchSavedIds = async () => {
        if (user?.role !== 'candidate') return;
        try {
            const { data } = await api.get('/jobs/saved');
            const ids = data.savedJobs.map((item) => item.jobId?._id).filter(Boolean);
            setSavedJobIds(ids);
        } catch {
            // Ignore silent fetch failure
        }
    };

    useEffect(() => {
        fetchJobs(page, filters);
    }, [page]);

    useEffect(() => {
        fetchSavedIds();
    }, [user]);

    const handleFilterChange = (e) => {
        setFilters({ ...filters, [e.target.name]: e.target.value });
    };

    const handleSearch = (e) => {
        e.preventDefault();
        setPage(1);
        fetchJobs(1, filters);
    };

    const handleReset = () => {
        const emptyFilters = { keyword: '', location: '', jobType: '', minSalary: '' };
        setFilters(emptyFilters);
        setPage(1);
        fetchJobs(1, emptyFilters);
    };

    const handleToggleSave = async (jobId) => {
        try {
            const { data } = await api.post(`/jobs/${jobId}/save`);
            if (data.saved) {
                setSavedJobIds((prev) => [...prev, jobId]);
            } else {
                setSavedJobIds((prev) => prev.filter((id) => id !== jobId));
            }
        } catch (err) {
            alert(err.response?.data?.message || 'Could not update saved jobs');
        }
    };

    return (
        <div className="container py-4">
            {/* Header */}
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h1 className="h3 fw-bold mb-1">Explore Open Opportunities</h1>
                    <p className="text-muted small mb-0">
                        Showing {jobs.length} of {totalJobs} active job postings
                    </p>
                </div>
            </div>

            {/* Search & Filter Form */}
            <form onSubmit={handleSearch} className="card shadow-sm border-0 p-3 mb-4">
                <div className="row g-2 align-items-end">
                    <div className="col-md-4">
                        <label className="form-label small fw-semibold text-muted mb-1">Keyword / Skill / Company</label>
                        <div className="input-group">
                            <span className="input-group-text bg-white">
                                <Search size={16} className="text-muted" />
                            </span>
                            <input
                                type="text"
                                name="keyword"
                                className="form-control"
                                placeholder="e.g. React, MERN, TechNova"
                                value={filters.keyword}
                                onChange={handleFilterChange}
                            />
                        </div>
                    </div>

                    <div className="col-md-3">
                        <label className="form-label small fw-semibold text-muted mb-1">Location</label>
                        <div className="input-group">
                            <span className="input-group-text bg-white">
                                <MapPin size={16} className="text-muted" />
                            </span>
                            <input
                                type="text"
                                name="location"
                                className="form-control"
                                placeholder="e.g. Bengaluru, Remote"
                                value={filters.location}
                                onChange={handleFilterChange}
                            />
                        </div>
                    </div>

                    <div className="col-md-2">
                        <label className="form-label small fw-semibold text-muted mb-1">Job Type</label>
                        <select
                            name="jobType"
                            className="form-select"
                            value={filters.jobType}
                            onChange={handleFilterChange}
                        >
                            <option value="">All Types</option>
                            <option value="Full-Time">Full-Time</option>
                            <option value="Part-Time">Part-Time</option>
                            <option value="Internship">Internship</option>
                            <option value="Contract">Contract</option>
                            <option value="Remote">Remote</option>
                        </select>
                    </div>

                    <div className="col-md-3 d-flex gap-2">
                        <button type="submit" className="btn btn-primary flex-grow-1">
                            Search
                        </button>
                        <button type="button" onClick={handleReset} className="btn btn-outline-secondary">
                            Reset
                        </button>
                    </div>
                </div>
            </form>

            {/* Error or Loading State */}
            {error && <div className="alert alert-danger">{error}</div>}

            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status"></div>
                    <p className="text-muted small mt-2">Loading jobs...</p>
                </div>
            ) : jobs.length === 0 ? (
                <div className="card border-0 shadow-sm p-5 text-center">
                    <h5 className="fw-bold">No matching jobs found</h5>
                    <p className="text-muted small mb-3">Try clearing your filters or searching with different keywords.</p>
                    <div>
                        <button onClick={handleReset} className="btn btn-outline-primary btn-sm">
                            Clear All Filters
                        </button>
                    </div>
                </div>
            ) : (
                <>
                    {/* Jobs Grid */}
                    <div className="row g-3">
                        {jobs.map((job) => {
                            const isSaved = savedJobIds.includes(job._id);
                            return (
                                <div className="col-md-6" key={job._id}>
                                    <div className="card h-100 shadow-sm border-0 p-3">
                                        <div className="card-body d-flex flex-column">
                                            <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                                                <div>
                                                    <h5 className="card-title fw-bold mb-1">
                                                        <Link to={`/jobs/${job._id}`} className="text-decoration-none text-dark">
                                                            {job.title}
                                                        </Link>
                                                    </h5>
                                                    <div className="text-muted small d-flex align-items-center gap-1">
                                                        <Building2 size={14} />
                                                        <span>{job.companyId?.name || 'Verified Company'}</span>
                                                    </div>
                                                </div>

                                                {user?.role === 'candidate' && (
                                                    <button
                                                        onClick={() => handleToggleSave(job._id)}
                                                        className={`btn btn-sm ${isSaved ? 'btn-warning text-dark' : 'btn-outline-secondary'
                                                            }`}
                                                        title={isSaved ? 'Remove from saved' : 'Save job'}
                                                    >
                                                        <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
                                                    </button>
                                                )}
                                            </div>

                                            {/* Metadata Badges */}
                                            <div className="d-flex flex-wrap gap-2 my-2 small text-muted">
                                                <span className="badge bg-primary-subtle text-primary">{job.jobType}</span>
                                                <span className="d-flex align-items-center gap-1">
                                                    <MapPin size={14} /> {job.location}
                                                </span>
                                                <span className="d-flex align-items-center gap-1">
                                                    <Briefcase size={14} /> {job.experience}
                                                </span>
                                            </div>

                                            {/* Salary & Skills */}
                                            {job.salaryRange?.max > 0 && (
                                                <p className="small fw-semibold text-success mb-2">
                                                    ₹{job.salaryRange.min.toLocaleString('en-IN')} – ₹
                                                    {job.salaryRange.max.toLocaleString('en-IN')} / yr
                                                </p>
                                            )}

                                            <div className="d-flex flex-wrap gap-1 mb-3">
                                                {job.requiredSkills?.slice(0, 4).map((skill, idx) => (
                                                    <span key={idx} className="badge bg-light text-dark border fw-normal">
                                                        {skill}
                                                    </span>
                                                ))}
                                            </div>

                                            {/* Footer */}
                                            <div className="mt-auto pt-2 border-top d-flex justify-content-between align-items-center">
                                                <span className="text-muted small d-flex align-items-center gap-1">
                                                    <Calendar size={14} />
                                                    Apply by {new Date(job.deadline).toLocaleDateString()}
                                                </span>
                                                <Link to={`/jobs/${job._id}`} className="btn btn-primary btn-sm">
                                                    View & Apply
                                                </Link>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="d-flex justify-content-center align-items-center gap-3 mt-4">
                            <button
                                className="btn btn-outline-primary btn-sm"
                                disabled={page <= 1}
                                onClick={() => setPage((p) => p - 1)}
                            >
                                Previous
                            </button>
                            <span className="small fw-semibold">
                                Page {page} of {totalPages}
                            </span>
                            <button
                                className="btn btn-outline-primary btn-sm"
                                disabled={page >= totalPages}
                                onClick={() => setPage((p) => p + 1)}
                            >
                                Next
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default Jobs;