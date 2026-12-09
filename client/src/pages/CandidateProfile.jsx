import { useEffect, useState } from 'react';
import { User, FileText, Upload, ExternalLink, CheckCircle, Camera, Sparkles } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const CandidateProfile = () => {
    const { user } = useAuth();

    const [formData, setFormData] = useState({
        headline: '',
        phone: '',
        location: '',
        skills: '',
        linkedin: '',
        github: '',
        bio: '',
    });
    const [avatarUrl, setAvatarUrl] = useState('');
    const [avatarFile, setAvatarFile] = useState(null);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);

    const [resumeUrl, setResumeUrl] = useState('');
    const [completion, setCompletion] = useState(0);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [parsing, setParsing] = useState(false);
    const [parsedPreview, setParsedPreview] = useState(null);
    const [resumeFile, setResumeFile] = useState(null);

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const { data } = await api.get('/candidates/profile');
                const profile = data.profile || data;
                setFormData({
                    headline: profile.headline || '',
                    phone: profile.phone || '',
                    location: profile.location || '',
                    skills: Array.isArray(profile.skills) ? profile.skills.join(', ') : '',
                    linkedin: profile.linkedin || '',
                    github: profile.github || '',
                    bio: profile.bio || '',
                });
                setAvatarUrl(profile.avatarUrl || '');
                setResumeUrl(profile.resumeUrl || '');
                setCompletion(profile.completionPercentage || 0);
            } catch (err) {
                // 404 is expected for a newly registered candidate who hasn't saved a profile yet
                if (err.response?.status !== 404) {
                    setError(err.response?.data?.message || 'Failed to load profile');
                }
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, []);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage('');
        setError('');

        try {
            const payload = {
                ...formData,
                skills: formData.skills
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
            };

            const { data } = await api.put('/candidates/profile', payload);
            const updated = data.profile || data;
            if (updated.completionPercentage !== undefined) {
                setCompletion(updated.completionPercentage);
            }
            setMessage('Profile details saved successfully!');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update profile');
        } finally {
            setSaving(false);
        }
    };

    const handleResumeUpload = async (e) => {
        e.preventDefault();
        if (!resumeFile) {
            setError('Please select a PDF file first.');
            return;
        }

        setUploading(true);
        setMessage('');
        setError('');

        try {
            const uploadData = new FormData();
            uploadData.append('resume', resumeFile);

            const { data } = await api.post('/candidates/resume', uploadData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            const updated = data.profile || data;
            setResumeUrl(data.resumeUrl || updated.resumeUrl || '');
            if (updated.completionPercentage !== undefined) {
                setCompletion(updated.completionPercentage);
            }
            setResumeFile(null);
            setMessage('Resume PDF uploaded to Cloudinary!');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to upload resume PDF');
        } finally {
            setUploading(false);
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
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
                <div>
                    <h1 className="h3 fw-bold mb-1">Candidate Profile</h1>
                    <p className="text-muted small mb-0">
                        Logged in as <strong>{user?.name}</strong> ({user?.email})
                    </p>
                </div>

                {/* Profile Completeness Bar */}
                <div className="card border-0 shadow-sm px-3 py-2" style={{ minWidth: '240px' }}>
                    <div className="d-flex justify-content-between small fw-semibold mb-1">
                        <span>Profile Completeness</span>
                        <span className="text-primary">{completion}%</span>
                    </div>
                    <div className="progress" style={{ height: '8px' }}>
                        <div
                            className="progress-bar bg-primary"
                            role="progressbar"
                            style={{ width: `${completion}%` }}
                        ></div>
                    </div>
                </div>
            </div>

            {message && (
                <div className="alert alert-success py-2 small d-flex align-items-center gap-2">
                    <CheckCircle size={16} /> {message}
                </div>
            )}
            {error && <div className="alert alert-danger py-2 small">{error}</div>}

            <div className="row g-4">
                {/* Left Column: Profile Details Form */}
                <div className="col-lg-8">
                    <div className="card shadow-sm border-0 p-4">
                        <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
                            <User size={18} className="text-primary" /> Personal & Professional Information
                        </h5>

                        <form onSubmit={handleSaveProfile}>
                            <div className="mb-3">
                                <label className="form-label small fw-semibold">Professional Headline</label>
                                <input
                                    type="text"
                                    name="headline"
                                    className="form-control"
                                    placeholder="e.g. Full-Stack MERN Developer | MCA Graduate"
                                    value={formData.headline}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="row g-3 mb-3">
                                <div className="col-md-6">
                                    <label className="form-label small fw-semibold">Phone Number</label>
                                    <input
                                        type="text"
                                        name="phone"
                                        className="form-control"
                                        placeholder="e.g. +91 9876543210"
                                        value={formData.phone}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label small fw-semibold">Current Location</label>
                                    <input
                                        type="text"
                                        name="location"
                                        className="form-control"
                                        placeholder="e.g. Chandigarh, India"
                                        value={formData.location}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="mb-3">
                                <label className="form-label small fw-semibold">
                                    Skills (Comma-separated)
                                </label>
                                <input
                                    type="text"
                                    name="skills"
                                    className="form-control"
                                    placeholder="e.g. JavaScript, React, Node.js, Express, MongoDB"
                                    value={formData.skills}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="row g-3 mb-3">
                                <div className="col-md-6">
                                    <label className="form-label small fw-semibold">LinkedIn URL</label>
                                    <input
                                        type="url"
                                        name="linkedin"
                                        className="form-control"
                                        placeholder="https://linkedin.com/in/username"
                                        value={formData.linkedin}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label small fw-semibold">GitHub / Portfolio URL</label>
                                    <input
                                        type="url"
                                        name="github"
                                        className="form-control"
                                        placeholder="https://github.com/username"
                                        value={formData.github}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="mb-4">
                                <label className="form-label small fw-semibold">Summary / Bio</label>
                                <textarea
                                    name="bio"
                                    rows="3"
                                    className="form-control"
                                    placeholder="Briefly describe your projects, academic background, and career goals..."
                                    value={formData.bio}
                                    onChange={handleChange}
                                ></textarea>
                            </div>

                            <button type="submit" className="btn btn-primary px-4" disabled={saving}>
                                {saving ? 'Saving Profile...' : 'Save Profile'}
                            </button>
                        </form>
                    </div>
                </div>

                {/* Right Column: Profile Picture + PDF Resume Upload & Parsing */}
                <div className="col-lg-4">
                    <div className="card shadow-sm border-0 p-4 mb-4">
                        <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
                            <Camera size={18} className="text-primary" /> Profile Picture
                        </h5>
                        <div className="d-flex align-items-center gap-3 mb-3">
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    alt={user?.name}
                                    className="rounded-circle object-fit-cover border"
                                    style={{ width: '64px', height: '64px' }}
                                />
                            ) : (
                                <div
                                    className="rounded-circle bg-light border d-flex align-items-center justify-content-center text-muted"
                                    style={{ width: '64px', height: '64px' }}
                                >
                                    <User size={28} />
                                </div>
                            )}
                            <div className="small text-muted">
                                JPG, PNG, or WEBP (max 2MB)
                            </div>
                        </div>
                        <div className="input-group input-group-sm">
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="form-control"
                                onChange={(e) => setAvatarFile(e.target.files[0])}
                            />
                            <button
                                type="button"
                                className="btn btn-outline-primary"
                                disabled={uploadingAvatar || !avatarFile}
                                onClick={async () => {
                                    if (!avatarFile) return;
                                    setUploadingAvatar(true);
                                    setError('');
                                    setMessage('');
                                    try {
                                        const fd = new FormData();
                                        fd.append('avatar', avatarFile);
                                        const { data } = await api.post('/candidates/avatar', fd, {
                                            headers: { 'Content-Type': 'multipart/form-data' },
                                        });
                                        setAvatarUrl(data.avatarUrl);
                                        setMessage('Profile picture updated!');
                                    } catch (err) {
                                        setError(err.response?.data?.message || 'Avatar upload failed');
                                    } finally {
                                        setUploadingAvatar(false);
                                    }
                                }}
                            >
                                {uploadingAvatar ? '...' : 'Upload'}
                            </button>
                        </div>
                    </div>

                    <div className="card shadow-sm border-0 p-4">
                        <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
                            <FileText size={18} className="text-primary" /> Resume (PDF)
                        </h5>

                        {resumeUrl ? (
                            <div className="alert alert-light border small mb-3">
                                <div className="fw-semibold text-success mb-1">Active Resume Saved</div>
                                <a
                                    href={resumeUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="btn btn-outline-primary btn-sm w-100 d-flex align-items-center justify-content-center gap-1"
                                >
                                    <span>View Uploaded PDF</span>
                                    <ExternalLink size={14} />
                                </a>
                            </div>
                        ) : (
                            <div className="alert alert-warning small mb-3">
                                No resume uploaded yet. Upload a PDF to apply quickly to jobs.
                            </div>
                        )}

                        <form onSubmit={handleResumeUpload}>
                            <div className="mb-3">
                                <label className="form-label small fw-semibold">
                                    {resumeUrl ? 'Replace Resume PDF' : 'Upload Resume PDF'}
                                </label>
                                <input
                                    type="file"
                                    accept=".pdf"
                                    className="form-control form-control-sm"
                                    onChange={(e) => setResumeFile(e.target.files[0])}
                                />
                                <div className="form-text small">PDF format only (max 5MB).</div>
                            </div>

                            <div className="d-grid gap-2">
                                <button
                                    type="submit"
                                    className="btn btn-dark btn-sm d-flex align-items-center justify-content-center gap-2"
                                    disabled={uploading}
                                >
                                    <Upload size={15} />
                                    <span>{uploading ? 'Uploading PDF...' : 'Upload Resume'}</span>
                                </button>

                                <button
                                    type="button"
                                    className="btn btn-outline-primary btn-sm d-flex align-items-center justify-content-center gap-2"
                                    disabled={parsing || (!resumeFile && !resumeUrl)}
                                    onClick={async () => {
                                        if (!resumeFile && !resumeUrl) return;
                                        setParsing(true);
                                        setError('');
                                        setParsedPreview(null);
                                        try {
                                            let res;
                                            if (resumeFile) {
                                                const fd = new FormData();
                                                fd.append('resume', resumeFile);
                                                res = await api.post('/candidates/parse-resume', fd, {
                                                    headers: { 'Content-Type': 'multipart/form-data' },
                                                });
                                            } else {
                                                res = await api.post('/candidates/parse-resume');
                                            }
                                            setParsedPreview(res.data.extracted);
                                        } catch (err) {
                                            setError(err.response?.data?.message || 'Resume parsing failed');
                                        } finally {
                                            setParsing(false);
                                        }
                                    }}
                                >
                                    <Sparkles size={15} />
                                    <span>{parsing ? 'Parsing PDF...' : 'Parse & Preview Details'}</span>
                                </button>
                            </div>
                        </form>

                        {parsedPreview && (
                            <div className="alert alert-info small mt-3 mb-0">
                                <div className="fw-bold mb-1">Extracted Resume Preview (Review Before Saving)</div>
                                {parsedPreview.name && <div><strong>Name:</strong> {parsedPreview.name}</div>}
                                {parsedPreview.phone && <div><strong>Phone:</strong> {parsedPreview.phone}</div>}
                                {parsedPreview.experienceSummary && (
                                    <div><strong>Experience:</strong> {parsedPreview.experienceSummary}</div>
                                )}
                                {parsedPreview.skills?.length > 0 && (
                                    <div><strong>Skills:</strong> {parsedPreview.skills.join(', ')}</div>
                                )}
                                <div className="d-flex gap-2 mt-2">
                                    <button
                                        type="button"
                                        className="btn btn-primary btn-sm"
                                        onClick={() => {
                                            setFormData((prev) => ({
                                                ...prev,
                                                phone: parsedPreview.phone || prev.phone,
                                                linkedin: parsedPreview.linkedin || prev.linkedin,
                                                github: parsedPreview.github || prev.github,
                                                skills:
                                                    parsedPreview.skills?.length > 0
                                                        ? Array.from(
                                                              new Set([
                                                                  ...prev.skills
                                                                      .split(',')
                                                                      .map((s) => s.trim())
                                                                      .filter(Boolean),
                                                                  ...parsedPreview.skills,
                                                              ])
                                                          ).join(', ')
                                                        : prev.skills,
                                            }));
                                            setMessage('Extracted fields applied to form. Review and click Save Profile.');
                                            setParsedPreview(null);
                                        }}
                                    >
                                        Apply to Form
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-light btn-sm"
                                        onClick={() => setParsedPreview(null)}
                                    >
                                        Dismiss
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CandidateProfile;