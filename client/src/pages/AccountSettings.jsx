import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings, AlertTriangle } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const AccountSettings = () => {
    const { user, updateUser, logout } = useAuth();
    const navigate = useNavigate();

    const [name, setName] = useState(user?.name || '');
    const [saving, setSaving] = useState(false);
    const [deactivating, setDeactivating] = useState(false);
    const [feedback, setFeedback] = useState({ type: '', text: '' });

    const handleUpdateName = async (e) => {
        e.preventDefault();
        setSaving(true);
        setFeedback({ type: '', text: '' });
        try {
            const { data } = await api.put('/auth/me', { name });
            updateUser(data.user);
            setFeedback({ type: 'success', text: 'Account name updated successfully.' });
        } catch (err) {
            setFeedback({
                type: 'danger',
                text: err.response?.data?.message || 'Failed to update account',
            });
        } finally {
            setSaving(false);
        }
    };

    const handleDeactivate = async () => {
        const confirmed = window.confirm(
            'Are you sure you want to deactivate your account? You will be logged out and unable to log in until an admin reactivates it.'
        );
        if (!confirmed) return;

        setDeactivating(true);
        try {
            await api.patch('/auth/deactivate');
            logout();
            navigate('/login');
        } catch (err) {
            setFeedback({
                type: 'danger',
                text: err.response?.data?.message || 'Failed to deactivate account',
            });
            setDeactivating(false);
        }
    };

    return (
        <div className="container py-4" style={{ maxWidth: '680px' }}>
            <h1 className="h3 fw-bold mb-1 d-flex align-items-center gap-2">
                <Settings className="text-primary" size={26} />
                <span>Account Settings</span>
            </h1>
            <p className="text-muted small mb-4">Manage your login details and account status</p>

            {feedback.text && (
                <div className={`alert alert-${feedback.type} py-2 small`}>{feedback.text}</div>
            )}

            <div className="card shadow-sm border-0 p-4 mb-4">
                <h2 className="h6 fw-bold mb-3">Account Information</h2>
                <form onSubmit={handleUpdateName}>
                    <div className="mb-3">
                        <label className="form-label small fw-semibold">Full Name</label>
                        <input
                            type="text"
                            className="form-control"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                    </div>
                    <div className="mb-3">
                        <label className="form-label small fw-semibold">Email</label>
                        <input type="email" className="form-control" value={user?.email || ''} disabled />
                    </div>
                    <div className="mb-3">
                        <label className="form-label small fw-semibold">Role</label>
                        <input
                            type="text"
                            className="form-control text-uppercase"
                            value={user?.role || ''}
                            disabled
                        />
                    </div>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                </form>
            </div>

            <div className="card border-danger-subtle shadow-sm p-4">
                <h2 className="h6 fw-bold text-danger d-flex align-items-center gap-2 mb-2">
                    <AlertTriangle size={18} />
                    <span>Deactivate Account</span>
                </h2>
                <p className="small text-muted mb-3">
                    Deactivating your account disables your login access immediately. An administrator can reactivate it later if needed.
                </p>
                <div>
                    <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={handleDeactivate}
                        disabled={deactivating}
                    >
                        {deactivating ? 'Deactivating...' : 'Deactivate My Account'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AccountSettings;
