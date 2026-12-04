import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import api from '../api/axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem('user');
        return savedUser ? JSON.parse(savedUser) : null;
    });

    const [token, setToken] = useState(() => localStorage.getItem('token') || null);
    const [unreadCount, setUnreadCount] = useState(0);
    const [liveNotification, setLiveNotification] = useState(null);

    const saveSession = (userData, jwtToken) => {
        localStorage.setItem('user', JSON.stringify(userData));
        localStorage.setItem('token', jwtToken);
        setUser(userData);
        setToken(jwtToken);
    };

    const updateUser = (userData) => {
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
    };

    const refreshUnreadCount = useCallback(async () => {
        if (!localStorage.getItem('token')) {
            setUnreadCount(0);
            return;
        }
        try {
            const { data } = await api.get('/notifications');
            setUnreadCount(data.unreadCount || 0);
        } catch {
            // ignore silent polling errors
        }
    }, []);

    useEffect(() => {
        if (!user?._id) {
            setUnreadCount(0);
            return;
        }

        refreshUnreadCount();

        const socket = io('http://localhost:5000', {
            transports: ['websocket', 'polling'],
        });

        socket.on('connect', () => {
            socket.emit('join', user._id);
        });

        socket.on('new_notification', (notification) => {
            setUnreadCount((prev) => prev + 1);
            setLiveNotification(notification);
        });

        return () => {
            socket.disconnect();
        };
    }, [user?._id, refreshUnreadCount]);

    const register = async (formData) => {
        const { data } = await api.post('/auth/register', formData);
        if (data.success) {
            saveSession(data.user, data.token);
        }
        return data;
    };

    const login = async (email, password) => {
        const { data } = await api.post('/auth/login', { email, password });
        if (data.success) {
            saveSession(data.user, data.token);
        }
        return data;
    };

    const logout = () => {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        setUser(null);
        setToken(null);
        setUnreadCount(0);
        setLiveNotification(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                unreadCount,
                liveNotification,
                clearLiveNotification: () => setLiveNotification(null),
                refreshUnreadCount,
                updateUser,
                register,
                login,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
