import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Briefcase } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AuthLanding = () => {
    const { user, login, register } = useAuth();
    const navigate = useNavigate();

    const [mode, setMode] = useState('login'); // 'login' | 'register'
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Login state
    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');

    // Register state
    const [regData, setRegData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'candidate',
    });

    if (user) {
        if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
        if (user.role === 'recruiter') return <Navigate to="/recruiter/dashboard" replace />;
        return <Navigate to="/jobs" replace />;
    }

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const data = await login(loginEmail, loginPassword);
            if (data.user.role === 'admin') navigate('/admin/dashboard');
            else if (data.user.role === 'recruiter') navigate('/recruiter/dashboard');
            else navigate('/jobs');
        } catch (err) {
            setError(err.response?.data?.message || 'Invalid email or password');
        } finally {
            setLoading(false);
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const data = await register(regData);
            if (data.user.role === 'recruiter') navigate('/recruiter/dashboard');
            else navigate('/candidate/profile');
        } catch (err) {
            setError(err.response?.data?.message || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container py-5">
            <div className="row align-items-center justify-content-center g-4">
                <div className="col-lg-6">
                    <div className="d-inline-flex align-items-center gap-2 text-primary fw-bold mb-2">
                        <Briefcase size={24} />
                        <span>HireSphere ATS</span>
                    </div>
                    <h1 className="display-6 fw-bold mb-3">
                        Connect Talent with Opportunity
                    </h1>
                    <p className="text-muted mb-4">
                        Search open roles, track applications, schedule interviews, and manage hiring pipelines in one unified platform.
                    </p>
                    <Link to="/jobs" className="btn btn-outline-primary btn-sm">
                        Browse Open Jobs as Guest
                    </Link>
                </div>

                <div className="col-md-8 col-lg-5">
                    <div className="card shadow-sm border-0 p-4">
                        <ul className="nav nav-pills nav-fill mb-4 bg-light p-1 rounded">
                            <li className="nav-item">
                                <button
                                    type="button"
                                    className={`nav-link ${mode === 'login' ? 'active fw-semibold' : 'text-dark'}`}
                                    onClick={() => {
                                        setMode('login');
                                        setError('');
                                    }}
                                >
                                    Login
                                </button>
                            </li>
                            <li className="nav-item">
                                <button
                                    type="button"
                                    className={`nav-link ${mode === 'register' ? 'active fw-semibold' : 'text-dark'}`}
                                    onClick={() => {
                                        setMode('register');
                                        setError('');
                                    }}
                                >
                                    Sign Up
                                </button>
                            </li>
                        </ul>

                        {error && <div className="alert alert-danger py-2 small">{error}</div>}

                        {mode === 'login' ? (
                            <form onSubmit={handleLogin}>
                                <div className="mb-3">
                                    <label className="form-label fw-semibold small">Email Address</label>
                                    <input
                                        type="email"
                                        className="form-control"
                                        placeholder="you@example.com"
                                        value={loginEmail}
                                        onChange={(e) => setLoginEmail(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="mb-3">
                                    <div className="d-flex justify-content-between align-items-center">
                                        <label className="form-label fw-semibold small mb-1">Password</label>
                                        <Link to="/forgot-password" className="small text-decoration-none">
                                            Forgot password?
                                        </Link>
                                    </div>
                                    <input
                                        type="password"
                                        className="form-control"
                                        placeholder="Enter your password"
                                        value={loginPassword}
                                        onChange={(e) => setLoginPassword(e.target.value)}
                                        required
                                    />
                                </div>

                                <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                                    {loading ? 'Signing in...' : 'Login'}
                                </button>
                            </form>
                        ) : (
                            <form onSubmit={handleRegister}>
                                <div className="mb-3">
                                    <label className="form-label fw-semibold small">Full Name</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        placeholder="Enter your full name"
                                        value={regData.name}
                                        onChange={(e) => setRegData({ ...regData, name: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold small">Email Address</label>
                                    <input
                                        type="email"
                                        className="form-control"
                                        placeholder="you@example.com"
                                        value={regData.email}
                                        onChange={(e) => setRegData({ ...regData, email: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold small">Password</label>
                                    <input
                                        type="password"
                                        className="form-control"
                                        placeholder="Minimum 6 characters"
                                        minLength={6}
                                        value={regData.password}
                                        onChange={(e) => setRegData({ ...regData, password: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="mb-4">
                                    <label className="form-label fw-semibold small">I want to</label>
                                    <select
                                        className="form-select"
                                        value={regData.role}
                                        onChange={(e) => setRegData({ ...regData, role: e.target.value })}
                                    >
                                        <option value="candidate">Find a Job (Candidate)</option>
                                        <option value="recruiter">Hire Talent (Recruiter)</option>
                                    </select>
                                </div>

                                <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                                    {loading ? 'Creating account...' : 'Create Account'}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AuthLanding;
