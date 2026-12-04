import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [resetInfo, setResetInfo] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setResetInfo(null);
        setLoading(true);

        try {
            const { data } = await api.post('/auth/forgot-password', { email });
            setResetInfo(data);
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to process password reset request');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container py-5">
            <div className="row justify-content-center">
                <div className="col-md-6 col-lg-5">
                    <div className="card shadow-sm border-0 p-4">
                        <h2 className="h4 fw-bold text-center mb-1">Forgot Password</h2>
                        <p className="text-muted text-center small mb-4">
                            Enter your account email to generate a password reset link
                        </p>

                        {error && <div className="alert alert-danger py-2 small">{error}</div>}

                        {resetInfo && (
                            <div className="alert alert-success small">
                                <div className="fw-semibold mb-1">{resetInfo.message}</div>
                                {resetInfo.resetToken && (
                                    <div>
                                        <Link
                                            to={`/reset-password/${resetInfo.resetToken}`}
                                            className="btn btn-sm btn-success mt-2"
                                        >
                                            Continue to Reset Password
                                        </Link>
                                    </div>
                                )}
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>
                            <div className="mb-3">
                                <label className="form-label fw-semibold small">Email Address</label>
                                <input
                                    type="email"
                                    className="form-control"
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>

                            <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                                {loading ? 'Generating link...' : 'Send Reset Link'}
                            </button>
                        </form>

                        <p className="text-center small text-muted mt-3 mb-0">
                            Remembered your password? <Link to="/login">Back to Login</Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;
