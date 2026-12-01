// Thin fetch wrapper that attaches the stored JWT and normalises errors.
const BASE = import.meta.env.VITE_API_URL || '/api';

export function getToken() {
  return localStorage.getItem('hirehub_token');
}

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch (_) {
    /* empty body */
  }
  if (!res.ok) {
    throw new Error((data && data.message) || `Request failed (${res.status})`);
  }
  return data;
}

export const authApi = {
  register: (payload) => api('/auth/register', { method: 'POST', body: payload, auth: false }),
  login: (payload) => api('/auth/login', { method: 'POST', body: payload, auth: false }),
  me: () => api('/auth/me'),
};

export const jobsApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined)
    ).toString();
    return api(`/jobs${qs ? `?${qs}` : ''}`, { auth: false });
  },
  detail: (id) => api(`/jobs/${id}`, { auth: false }),
  create: (payload) => api('/jobs', { method: 'POST', body: payload }),
  update: (id, payload) => api(`/jobs/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => api(`/jobs/${id}`, { method: 'DELETE' }),
  mine: () => api('/jobs/mine'),
};

export const applicationsApi = {
  apply: (payload) => api('/applications', { method: 'POST', body: payload }),
  my: () => api('/applications/my'),
  forJob: (jobId) => api(`/applications/job/${jobId}`),
  updateStatus: (id, status) =>
    api(`/applications/${id}/status`, { method: 'PUT', body: { status } }),
  withdraw: (id) => api(`/applications/${id}`, { method: 'DELETE' }),
};

export const usersApi = {
  saved: () => api('/users/saved'),
  save: (jobId) => api(`/users/saved/${jobId}`, { method: 'POST' }),
  unsave: (jobId) => api(`/users/saved/${jobId}`, { method: 'DELETE' }),
};
