const RAW_API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:5001'
)
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '');

const API_BASE_URL = `${RAW_API_BASE}/api`;

export const TOKEN_STORAGE_KEY = 'jobtrack_token';
export const USER_STORAGE_KEY = 'jobtrack_user';

let onUnauthorizedCallback = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorizedCallback = typeof handler === 'function' ? handler : null;
}

export class ApiError extends Error {
  constructor(message, { status = 0, errors = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export async function request(path, options = {}) {
  const { headers, token, skipAuthRedirect = false, ...rest } = options;
  const authToken = token !== undefined ? token : getStoredToken();

  const requestHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (authToken && !requestHeaders.Authorization) {
    requestHeaders.Authorization = `Bearer ${authToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: requestHeaders,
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
    if (response.status === 401 && !skipAuthRedirect && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }

    const message =
      data?.message || `Request failed with status ${response.status}.`;
    const errors =
      data?.errors && typeof data.errors === 'object' ? data.errors : null;
    throw new ApiError(message, { status: response.status, errors });
  }

  return data;
}

export function loginRequest(email, password) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    skipAuthRedirect: true,
    token: '',
  });
}

export function registerRequest(name, email, password) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
    skipAuthRedirect: true,
    token: '',
  });
}

export function googleLoginRequest(credential) {
  return request('/auth/google', {
    method: 'POST',
    body: JSON.stringify({ credential }),
    skipAuthRedirect: true,
    token: '',
  });
}

export function forgotPasswordRequest(email) {
  return request('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
    skipAuthRedirect: true,
    token: '',
  });
}

export function resetPasswordRequest(token, password) {
  return request('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, password }),
    skipAuthRedirect: true,
    token: '',
  });
}

export function fetchMeRequest({ token, signal } = {}) {
  return request('/auth/me', {
    token,
    signal,
    skipAuthRedirect: true,
  });
}
