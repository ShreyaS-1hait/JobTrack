const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5001/api').replace(
  /\/+$/,
  ''
);

export class ApiError extends Error {
  constructor(message, { status = 0, errors = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

async function request(path, options = {}) {
  const { headers, ...rest } = options;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      ...rest,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(
      'Unable to reach the JobTrack server. Make sure the backend is running on port 5001.'
    );
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message =
      data?.message || `Request failed with status ${response.status}.`;
    const errors =
      data?.errors && typeof data.errors === 'object' ? data.errors : null;
    throw new ApiError(message, { status: response.status, errors });
  }

  return data;
}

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
