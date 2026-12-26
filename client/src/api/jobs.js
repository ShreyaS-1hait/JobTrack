import { ApiError, request } from './http.js';

export { ApiError };

export function fetchJobs({ status, q, sortBy, order, signal } = {}) {
  const params = new URLSearchParams();
  if (status && status !== 'All') params.set('status', status);
  if (q && q.trim()) params.set('q', q.trim());
  if (sortBy) params.set('sortBy', sortBy);
  if (order) params.set('order', order);

  const queryString = params.toString();
  return request(`/jobs${queryString ? `?${queryString}` : ''}`, { signal });
}

export function fetchJobById(id, { signal } = {}) {
  return request(`/jobs/${encodeURIComponent(id)}`, { signal });
}

export function createJob(payload) {
  return request('/jobs', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateJob(id, payload) {
  return request(`/jobs/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteJob(id) {
  return request(`/jobs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
