import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest, clearStoredToken, setStoredToken } from '../lib/api';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData?.session) {
        clearStoredToken();
        setUser(null);
        setCompany(null);
        setVehicle(null);
        return;
      }
      setStoredToken(sessionData.session.access_token, true);
      const data = await apiRequest('/auth/me');
      setUser(data.user);
      setCompany(data.company);
      setVehicle(data.vehicle || null);
    } catch {
      setUser(null);
      setCompany(null);
      setVehicle(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        clearStoredToken();
        setUser(null);
        setCompany(null);
        setVehicle(null);
      } else if (event === 'TOKEN_REFRESHED' && session?.access_token) {
        setStoredToken(session.access_token, true);
      }
    });
    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, [loadSession]);

  const login = async ({ role, identifier, password, remember = true }) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ role, identifier, password }),
    });
    if (!data?.token || !data?.user) {
      throw new Error('Unable to sign in: invalid response from Supabase Auth.');
    }
    setStoredToken(data.token, remember);
    setUser(data.user);
    setCompany(data.company);
    return data;
  };

  const applySession = (session, remember = true) => {
    if (!session?.token || !session?.user) {
      throw new Error('Unable to start session: invalid response from Supabase Auth.');
    }
    const { token, user: nextUser, company: nextCompany, vehicle: nextVehicle } = session;
    setStoredToken(token, remember);
    setUser(nextUser);
    setCompany(nextCompany || null);
    setVehicle(nextVehicle || null);
  };

  const logout = async () => {
    await supabase.auth.signOut().catch(() => {});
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
