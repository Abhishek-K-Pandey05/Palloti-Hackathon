import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest, clearStoredToken, getStoredToken, setStoredToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setCompany(null);
      setVehicle(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest('/auth/me');
      setUser(data.user);
      setCompany(data.company);
      setVehicle(data.vehicle || null);
    } catch {
      clearStoredToken();
      setUser(null);
      setCompany(null);
      setVehicle(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async ({ role, identifier, password, remember = true }) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ role, identifier, password }),
    });
    if (!data?.token || !data?.user) {
      throw new Error('Unable to sign in: invalid response from server.');
    }
    setStoredToken(data.token, remember);
    setUser(data.user);
    setCompany(data.company);
    return data;
  };

  const applySession = (session, remember = true) => {
    if (!session?.token || !session?.user) {
      throw new Error('Unable to start session: invalid response from server.');
    }
    const { token, user: nextUser, company: nextCompany } = session;
    setStoredToken(token, remember);
    setUser(nextUser);
    setCompany(nextCompany || null);
  };

  const logout = () => {
    clearStoredToken();
    setUser(null);
    setCompany(null);
    setVehicle(null);
  };

  return (
    <AuthContext.Provider value={{ user, company, vehicle, loading, login, logout, applySession, refreshSession: loadSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
