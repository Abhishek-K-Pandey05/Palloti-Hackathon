import { Capacitor } from '@capacitor/core';
import { handleOfflineRequest } from './offlineApi';

const CUSTOM_API_KEY = 'sankalpev_api_url';
const OFFLINE_FLAG_KEY = 'sankalpev_offline_active';

export function getApiBase() {
  const custom = typeof window !== 'undefined' ? localStorage.getItem(CUSTOM_API_KEY) : '';
  return (custom || import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
}

export function hasConfiguredRemoteApi() {
  const custom = typeof window !== 'undefined' ? localStorage.getItem(CUSTOM_API_KEY) : '';
  return Boolean(custom || import.meta.env.VITE_API_URL);
}

export function isOfflineDemoMode() {
  if (typeof window === 'undefined') return false;
  if (Capacitor.isNativePlatform() && !hasConfiguredRemoteApi()) return true;
  return sessionStorage.getItem(OFFLINE_FLAG_KEY) === '1';
}

export function setCustomApiUrl(url) {
  const cleaned = String(url || '').trim().replace(/\/$/, '');
  if (cleaned) {
    localStorage.setItem(CUSTOM_API_KEY, cleaned);
    sessionStorage.removeItem(OFFLINE_FLAG_KEY);
  } else {
    localStorage.removeItem(CUSTOM_API_KEY);
  }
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

export async function apiRequest(path, options = {}) {
  const isNative = typeof window !== 'undefined' && Capacitor.isNativePlatform();
  const hasRemote = hasConfiguredRemoteApi();

  // In native Android APK without a configured live backend URL, immediately use
  // the local on-device demo API instead of hitting Capacitor's HTML SPA fallback.
  if (isNative && !hasRemote) {
    sessionStorage.setItem(OFFLINE_FLAG_KEY, '1');
    return handleOfflineRequest(path, options);
  }

  const token = getStoredToken();
  const apiBase = getApiBase();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let res;
  try {
    res = await fetch(`${apiBase}${path}`, {
      ...options,
      headers,
    });
  } catch {
    if (!hasRemote && isNative) {
      sessionStorage.setItem(OFFLINE_FLAG_KEY, '1');
      return handleOfflineRequest(path, options);
    }
    throw new Error(
      `Unable to reach the SankalpEV server (${apiBase}). Please check your internet connection or server URL.`
    );
  }

  if (options.raw) {
    if (!res.ok) {
      throw new Error(`Request failed (${res.status})`);
    }
    return res;
  }

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  // Guard against SPA fallback returning index.html with HTTP 200 (the root cause of
  // "Cannot read properties of null (reading 'token')").
  if (!isJson) {
    if (!hasRemote) {
      sessionStorage.setItem(OFFLINE_FLAG_KEY, '1');
      return handleOfflineRequest(path, options);
    }
    throw new Error(
      `Server returned an unexpected non-JSON response (${res.status}). Verify your API URL: ${apiBase}`
    );
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed with status ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  if (data === null || typeof data !== 'object') {
    throw new Error('Server returned an empty response. Please try again.');
  }

  sessionStorage.removeItem(OFFLINE_FLAG_KEY);
  return data;
}
