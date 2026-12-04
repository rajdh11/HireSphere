import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, MapPin, Building2, Trash2 } from 'lucide-react';
import api from '../api/axios';

const SavedJobs = () => {
    const [savedJobs, setSavedJobs] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchSavedJobs = async () => {
        try {
            const { data } = await api.get('/jobs/saved');
            setSavedJobs(data.savedJobs.filter((item) => item.jobId));
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSavedJobs();
    }, []);

    const handleRemove = async (jobId) => {
        try {
            await api.post(`/jobs/${jobId}/save`);
            setSavedJobs((prev) => prev.filter((item) => item.jobId._id !== jobId));
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to remove saved job');
        }
    };

    return (
        <div className="container py-4">
            <div className="d-flex align-items-center gap-2 mb-4">
                <Bookmark className="text-warning" size={24} />
                <h1 className="h3 fw-bold mb-0">Saved Jobs Wishlist</h1>
            </div>

            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status"></div>
                </div>
            ) : savedJobs.length === 0 ? (
                <div className="card shadow-sm border-0 p-5 text-center">
                    <h5 className="fw-bold">No saved jobs yet</h5>
                    <p className="text-muted small mb-3">
                        Bookmark jobs while browsing so you can review and apply to them later.
                    </p>
                    <div>
                        <Link to="/jobs" className="btn btn-primary btn-sm">
                            Browse Open Jobs
                        </Link>
                    </div>
                </div>
            ) : (
                <div className="row g-3">
                    {savedJobs.map(({ _id, jobId }) => (
                        <div className="col-md-6" key={_id}>
                            <div className="card shadow-sm border-0 p-3 h-100">
                                <div className="card-body d-flex flex-column">
                                    <div className="d-flex justify-content-between align-items-start mb-2">
                                        <div>
                                            <h5 className="fw-bold mb-1">{jobId.title}</h5>
                                            <div className="text-muted small d-flex align-items-center gap-1">
                                                <Building2 size={14} />
                                                <span>{jobId.companyId?.name}</span>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleRemove(jobId._id)}
                                            className="btn btn-outline-danger btn-sm"
                                            title="Remove from wishlist"
                                        >
                                            <Trash2 size={15} />
                                        </button>
                                    </div>

                                    <div className="d-flex gap-2 small text-muted my-2">
                                        <span className="badge bg-primary-subtle text-primary">{jobId.jobType}</span>
                                        <span className="d-flex align-items-center gap-1">
                                            <MapPin size={14} /> {jobId.location}
                                        </span>
                                    </div>

                                    <div className="mt-auto pt-3 border-top d-flex justify-content-between align-items-center">
                                        <span className="small text-muted">
                                            Status: <strong className="text-capitalize">{jobId.status}</strong>
                                        </span>
                                        <Link to={`/jobs/${jobId._id}`} className="btn btn-primary btn-sm">
                                            View & Apply
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default SavedJobs;