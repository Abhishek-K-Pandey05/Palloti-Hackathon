import { handleSupabaseRequest } from './supabaseApi';

export function isOfflineDemoMode() {
  return false;
}

export function getStoredToken() {
  return localStorage.getItem('ev_fleet_token') || sessionStorage.getItem('ev_fleet_token');
}

export function setStoredToken(token, remember = true) {
  if (!token) return;
  if (remember) {
    localStorage.setItem('ev_fleet_token', token);
    sessionStorage.removeItem('ev_fleet_token');
  } else {
    sessionStorage.setItem('ev_fleet_token', token);
    localStorage.removeItem('ev_fleet_token');
  }
}

export function clearStoredToken() {
  localStorage.removeItem('ev_fleet_token');
  sessionStorage.removeItem('ev_fleet_token');
}

/**
 * All SankalpEV web & Android APK requests go directly to Supabase
 * (Postgres + Strict Auth + Row Level Security + Realtime).
 */
export async function apiRequest(path, options = {}) {
  return handleSupabaseRequest(path, options);
}
