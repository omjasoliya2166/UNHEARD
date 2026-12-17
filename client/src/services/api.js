const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const TOKEN_KEY = 'unheard_token';
const AUTH_TYPE_KEY = 'unheard_auth_type'; // 'anon' | 'user'

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredAuthType() {
  return localStorage.getItem(AUTH_TYPE_KEY);
}

export function setStoredAuth(token, type) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(AUTH_TYPE_KEY, type);
  } else {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(AUTH_TYPE_KEY);
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token && !options.skipAuth) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.details = data.details;
    throw err;
  }

  return data;
}
