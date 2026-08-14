import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem('devpulse_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch (err) {
      localStorage.removeItem('devpulse_token');
      localStorage.removeItem('devpulse_user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (email, password) => {
    setAuthError('');
    try {
      const { data } = await api.post('/auth/login', { email, password });
      localStorage.setItem('devpulse_token', data.token);
      localStorage.setItem('devpulse_user', JSON.stringify(data.user));
      setUser(data.user);
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.message || 'Unable to log in. Please try again.';
      setAuthError(message);
      return { success: false, message };
    }
  };

  const register = async (payload) => {
    setAuthError('');
    try {
      const { data } = await api.post('/auth/register', payload);
      localStorage.setItem('devpulse_token', data.token);
      localStorage.setItem('devpulse_user', JSON.stringify(data.user));
      setUser(data.user);
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.message || 'Unable to create account. Please try again.';
      setAuthError(message);
      return { success: false, message };
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      // no-op — clear local state regardless of network outcome
    }
    localStorage.removeItem('devpulse_token');
    localStorage.removeItem('devpulse_user');
    setUser(null);
  };

  const updateUserLocal = (updatedFields) => {
    setUser((prev) => {
      const next = { ...prev, ...updatedFields };
      localStorage.setItem('devpulse_user', JSON.stringify(next));
      return next;
    });
  };

  const value = {
    user,
    loading,
    authError,
    isAdmin: user?.role === 'admin',
    login,
    register,
    logout,
    updateUserLocal
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};

export default AuthContext;
