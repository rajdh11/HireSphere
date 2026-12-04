import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CheckCircle, Clock, XCircle, ArrowRight } from 'lucide-react';
import api from '../api/axios';

const CompanyProfile = () => {
    const [formData, setFormData] = useState({
        name: '',
        industry: '',
        location: '',
        website: '',
        description: '',
    });
    const [verificationStatus, setVerificationStatus] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchCompany = async () => {
            try {
                const { data } = await api.get('/companies/my-company');
                if (data.company) {
                    setFormData({
                        name: data.company.name || '',
                        industry: data.company.industry || '',
                        location: data.company.location || '',
                        website: data.company.website || '',
                        description: data.company.description || '',
                    });
                    setVerificationStatus(data.company.verificationStatus);
                }
            } catch (err) {
                // 404 is expected if the recruiter has not registered a company yet
                if (err.response?.status !== 404) {
                    setError(err.response?.data?.message || 'Failed to load company profile');
                }
            } finally {
                setLoading(false);
            }
        };

        fetchCompany();
    }, []);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage('');
        setError('');

        try {
            const { data } = await api.post('/companies', formData);
            setVerificationStatus(data.company.verificationStatus);
            setMessage(data.message || 'Company profile saved successfully!');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save company profile');
        } finally {
            setSaving(false);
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
            <div className="row justify-content-center">
                <div className="col-lg-8">
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                        <div>
                            <h1 className="h3 fw-bold mb-1">Company Profile & Verification</h1>
                            <p className="text-muted small mb-0">
                                Admin approval is required before your company can publish job openings.
                            </p>
                        </div>
                        {verificationStatus === 'approved' && (
                            <Link to="/recruiter/dashboard" className="btn btn-primary btn-sm d-flex align-items-center gap-1">
                                <span>Go to Dashboard</span>
                                <ArrowRight size={15} />
                            </Link>
                        )}
                    </div>

                    {/* Verification Status Banner */}
                    {verificationStatus === 'approved' && (
                        <div className="alert alert-success d-flex align-items-center gap-2 small">
                            <CheckCircle size={18} />
                            <span>
                                <strong>Verified Company:</strong> Your company is approved. You can post and manage jobs now.
                            </span>
                        </div>
                    )}

                    {verificationStatus === 'pending' && (
                        <div className="alert alert-warning d-flex align-items-center gap-2 small">
                            <Clock size={18} />
                            <span>
                                <strong>Pending Admin Review:</strong> Your company profile is awaiting verification by an Administrator.
                            </span>
                        </div>
                    )}

                    {verificationStatus === 'rejected' && (
                        <div className="alert alert-danger d-flex align-items-center gap-2 small">
                            <XCircle size={18} />
                            <span>
                                <strong>Verification Rejected:</strong> Please review your company details and contact an Administrator.
                            </span>
                        </div>
                    )}

                    {message && <div className="alert alert-success py-2 small">{message}</div>}
                    {error && <div className="alert alert-danger py-2 small">{error}</div>}

                    <div className="card shadow-sm border-0 p-4">
                        <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
                            <Building2 size={18} className="text-primary" /> Organization Details
                        </h5>

                        <form onSubmit={handleSubmit}>
                            <div className="row g-3 mb-3">
                                <div className="col-md-6">
                                    <label className="form-label small fw-semibold">Company Name *</label>
                                    <input
                                        type="text"
                                        name="name"
                                        className="form-control"
                                        placeholder="e.g. TechNova Solutions"
                                        value={formData.name}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label small fw-semibold">Industry *</label>
                                    <input
                                        type="text"
                                        name="industry"
                                        className="form-control"
                                        placeholder="e.g. Information Technology"
                                        value={formData.industry}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="row g-3 mb-3">
                                <div className="col-md-6">
                                    <label className="form-label small fw-semibold">Headquarters Location *</label>
                                    <input
                                        type="text"
                                        name="location"
                                        className="form-control"
                                        placeholder="e.g. Bengaluru, India"
                                        value={formData.location}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label small fw-semibold">Official Website</label>
                                    <input
                                        type="url"
                                        name="website"
                                        className="form-control"
                                        placeholder="https://company.com"
                                        value={formData.website}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="mb-4">
                                <label className="form-label small fw-semibold">Company Description *</label>
                                <textarea
                                    name="description"
                                    rows="4"
                                    className="form-control"
                                    placeholder="Describe your company's mission, products, and work culture..."
                                    value={formData.description}
                                    onChange={handleChange}
                                    required
                                ></textarea>
                            </div>

                            <button type="submit" className="btn btn-primary px-4" disabled={saving}>
                                {saving ? 'Saving...' : verificationStatus ? 'Update Company Profile' : 'Submit for Verification'}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CompanyProfile;