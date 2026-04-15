const TOKEN_KEY = 'dsa_sheet_token';

/** Base URL for the API. Empty in local dev → same-origin `/api` + Vite dev proxy. */
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

if (import.meta.env.PROD && !API_BASE) {
  // eslint-disable-next-line no-console
  console.info(
    '[DSA Sheet] Using same-origin /api. On Vercel, add vercel.json rewrite to Render (see repo) or set VITE_API_URL.'
  );
}

function apiUrl(path) {
  const p = path.startsWith('/') ? path : `/${path}`;
  return API_BASE ? `${API_BASE}${p}` : p;
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const headers = { ...options.headers };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(apiUrl(path), { ...options, headers });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { error: text || 'Invalid response' };
  }
  if (!res.ok) {
    const err = new Error(data?.error || res.statusText || 'Request failed');
    err.status = res.status;
    err.body = data;
    throw err;
  }
  return data;
}

export const api = {
  login: (body) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request('/api/auth/me'),
  topics: () => request('/api/topics'),
  topicBySlug: (slug) => request(`/api/topics/${encodeURIComponent(slug)}`),
  progress: () => request('/api/progress'),
  setProblemProgress: (problemId, completed) =>
    request(`/api/progress/${encodeURIComponent(problemId)}`, {
      method: 'PUT',
      body: JSON.stringify({ completed }),
    }),
};
