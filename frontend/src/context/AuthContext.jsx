// Global authentication & consent state for SoulConnect.
// Restores the user's session on page refresh using GET /api/auth/me.

import { createContext, useContext, useEffect, useState } from 'react';
import apiClient from '../api/client';

const AuthContext = createContext(null);

export function getHomePathForRole(role, consent) {
  if (role === 'student') {
    const hasActiveConsent = Boolean(consent && !consent.withdrawnAt);
    return hasActiveConsent ? '/student' : '/consent';
  }
  if (role === 'counsellor') return '/counsellor';
  if (role === 'moderator' || role === 'admin') return '/admin';
  return '/';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [consent, setConsent] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = async () => {
    const token = localStorage.getItem('soulconnect_token');
    if (!token) {
      setUser(null);
      setConsent(null);
      setLoading(false);
      return;
    }

    try {
      const res = await apiClient.get('/auth/me');
      setUser(res.data.user);
      setConsent(res.data.consent);
    } catch (err) {
      localStorage.removeItem('soulconnect_token');
      setUser(null);
      setConsent(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshMe();
  }, []);

  const login = async (email, password) => {
    const res = await apiClient.post('/auth/login', { email, password });
    localStorage.setItem('soulconnect_token', res.data.token);
    setUser(res.data.user);
    setConsent(res.data.consent);
    return res.data;
  };

  const register = async ({ name, email, password, acceptedDisclaimer }) => {
    const res = await apiClient.post('/auth/register', {
      name,
      email,
      password,
      acceptedDisclaimer,
    });
    localStorage.setItem('soulconnect_token', res.data.token);
    setUser(res.data.user);
    setConsent(res.data.consent);
    return res.data;
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch (err) {
      // Proceed with local sign-out even if token already expired
    } finally {
      localStorage.removeItem('soulconnect_token');
      setUser(null);
      setConsent(null);
    }
  };

  const acceptConsent = async (shareAssessmentsWithCounsellor) => {
    const res = await apiClient.post('/consent', { shareAssessmentsWithCounsellor });
    setConsent(res.data.consent);
    return res.data.consent;
  };

  const withdrawConsent = async () => {
    const res = await apiClient.patch('/consent/withdraw');
    setConsent(res.data.consent);
    return res.data;
  };

  const hasActiveConsent = Boolean(consent && !consent.withdrawnAt);

  return (
    <AuthContext.Provider
      value={{
        user,
        consent,
        hasActiveConsent,
        loading,
        login,
        register,
        logout,
        refreshMe,
        acceptConsent,
        withdrawConsent,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
