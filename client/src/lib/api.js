const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getStoredToken() {
  return localStorage.getItem('ev_fleet_token') || sessionStorage.getItem('ev_fleet_token');
}

export function setStoredToken(token, remember = true) {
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
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (options.raw) {
    if (!res.ok) {
      throw new Error(`Request failed (${res.status})`);
    }
    return res;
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

  return data;
}
