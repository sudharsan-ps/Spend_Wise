// Thin fetch wrapper: throws Error with `.details` (field errors) on non-2xx.
async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.details = data.details;
    throw err;
  }
  return data;
}

const qs = (filters) => {
  const p = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const api = {
  categories: () => request('/categories'),
  list: (filters) => request(`/expenses${qs(filters)}`),
  summary: (filters) => request(`/expenses/summary${qs(filters)}`),
  create: (body) => request('/expenses', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => request(`/expenses/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (id) => request(`/expenses/${id}`, { method: 'DELETE' }),
};
