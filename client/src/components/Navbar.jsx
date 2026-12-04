import { Link, useNavigate } from 'react-router-dom';
import { Briefcase, LogOut, UserCircle, Bell, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
    const { user, logout, unreadCount, liveNotification, clearLiveNotification } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav className="navbar navbar-expand-lg navbar-light bg-white border-bottom shadow-sm sticky-top">
            <div className="container">
                <Link className="navbar-brand fw-bold text-primary d-flex align-items-center gap-2" to="/">
                    <Briefcase size={22} />
                    <span>HireSphere</span>
                </Link>

                <button
                    className="navbar-toggler"
                    type="button"
                    data-bs-toggle="collapse"
                    data-bs-target="#mainNavbar"
                >
                    <span className="navbar-toggler-icon"></span>
                </button>

                <div className="collapse navbar-collapse" id="mainNavbar">
                    <ul className="navbar-nav me-auto mb-2 mb-lg-0">
                        <li className="nav-item">
                            <Link className="nav-link" to="/jobs">
                                Browse Jobs
                            </Link>
                        </li>

                        {user?.role === 'candidate' && (
                            <>
                                <li className="nav-item">
                                    <Link className="nav-link" to="/candidate/applications">
                                        My Applications
                                    </Link>
                                </li>
                                <li className="nav-item">
                                    <Link className="nav-link" to="/candidate/saved">
                                        Saved Jobs
                                    </Link>
                                </li>
                                <li className="nav-item">
                                    <Link className="nav-link" to="/candidate/profile">
                                        My Profile
                                    </Link>
                                </li>
                            </>
                        )}

                        {user?.role === 'recruiter' && (
                            <>
                                <li className="nav-item">
                                    <Link className="nav-link" to="/recruiter/dashboard">
                                        Recruiter Dashboard
                                    </Link>
                                </li>
                                <li className="nav-item">
                                    <Link className="nav-link" to="/recruiter/company">
                                        Company Profile
                                    </Link>
                                </li>
                            </>
                        )}

                        {user?.role === 'admin' && (
                            <li className="nav-item">
                                <Link className="nav-link" to="/admin/dashboard">
                                    Admin Panel
                                </Link>
                            </li>
                        )}
                    </ul>

                    <div className="d-flex align-items-center gap-2">
                        {!user ? (
                            <>
                                <Link to="/login" className="btn btn-outline-primary btn-sm px-3">
                                    Login
                                </Link>
                                <Link to="/register" className="btn btn-primary btn-sm px-3">
                                    Register
                                </Link>
                            </>
                        ) : (
                            <>
                                {user.role === 'candidate' && (
                                    <Link
                                        to="/candidate/applications"
                                        className="btn btn-light btn-sm border position-relative d-flex align-items-center"
                                        title="Notifications"
                                    >
                                        <Bell size={16} />
                                        {unreadCount > 0 && (
                                            <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                                                {unreadCount}
                                            </span>
                                        )}
                                    </Link>
                                )}
                                <Link
                                    to="/account"
                                    className="badge bg-light text-dark border d-flex align-items-center gap-1 py-2 px-3 text-decoration-none"
                                    title="Account Settings & Deactivation"
                                >
                                    <UserCircle size={16} className="text-primary" />
                                    <span>{user.name}</span>
                                    <span className="text-uppercase text-muted ms-1">({user.role})</span>
                                </Link>
                                <button
                                    onClick={handleLogout}
                                    className="btn btn-outline-danger btn-sm d-flex align-items-center gap-1"
                                >
                                    <LogOut size={15} />
                                    <span>Logout</span>
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>
            {liveNotification && (
                <div
                    className="position-fixed bottom-0 end-0 m-3 p-3 bg-white border border-primary rounded shadow"
                    style={{ zIndex: 1080, maxWidth: '340px' }}
                >
                    <div className="d-flex justify-content-between align-items-start gap-2">
                        <div>
                            <div className="fw-bold small text-primary">{liveNotification.title}</div>
                            <div className="small text-muted">{liveNotification.message}</div>
                        </div>
                        <button
                            type="button"
                            className="btn btn-sm btn-link text-muted p-0"
                            onClick={clearLiveNotification}
                        >
                            <X size={15} />
                        </button>
                    </div>
                </div>
            )}
        </nav>
    );
};

export default Navbar;