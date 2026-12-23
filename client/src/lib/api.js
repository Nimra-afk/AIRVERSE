// Every call to the Express backend goes through this file, so the server
// address lives in one place. Set it in client/.env.local:
// NEXT_PUBLIC_API_URL=http://localhost:5000
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:5000').replace(/\/+$/, '');

// Thrown for every failed request. "message" is safe to show to the student.
export class ApiError extends Error {
  constructor(message, status = 0, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status; // HTTP status, or 0 if the server could not be reached
    this.data = data; // the backend's JSON body, when there was one
  }
}

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'We could not reach the server. Check your connection and try again.',
      0
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // the response was not JSON
  }

  if (!response.ok) {
    throw new ApiError(
      (data && data.message) || 'Something went wrong. Please try again.',
      response.status,
      data
    );
  }
  return data;
}

// The four authentication endpoints. Request bodies match the backend exactly.
export const authApi = {
  register: ({ name, email, password, studentId }) =>
    apiRequest('/api/auth/register', {
      method: 'POST',
      body: { name, email, password, studentId },
    }),
  login: ({ email, password }) =>
    apiRequest('/api/auth/login', { method: 'POST', body: { email, password } }),
  verifyEmail: ({ email, otp }) =>
    apiRequest('/api/auth/verify-email', { method: 'POST', body: { email, otp } }),
  resendOtp: ({ email }) =>
    apiRequest('/api/auth/resend-otp', { method: 'POST', body: { email } }),
};

// Public event discovery. Only approved events come back from these endpoints.
export const eventsApi = {
  list: ({ category, search, limit } = {}) => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (search) params.set('search', search);
    if (limit) params.set('limit', String(limit));
    const query = params.toString();
    return apiRequest(`/api/events${query ? `?${query}` : ''}`);
  },
  getById: (id) => apiRequest(`/api/events/${id}`),
};

// Student registrations. Every call needs the JWT from the login session.
export const registrationsApi = {
  register: (eventId, token) =>
    apiRequest(`/api/registrations/${eventId}`, { method: 'POST', token }),
  listMine: (token) => apiRequest('/api/registrations/my', { token }),
  cancel: (registrationId, token) =>
    apiRequest(`/api/registrations/${registrationId}/cancel`, {
      method: 'PATCH',
      token,
    }),
};

// Organizer event management. Every call needs an organizer's JWT.
export const organizerApi = {
  createEvent: (body, token) =>
    apiRequest('/api/events', { method: 'POST', body, token }),
  listMine: (token) => apiRequest('/api/events/mine', { token }),
  updateEvent: (eventId, body, token) =>
    apiRequest(`/api/events/${eventId}`, { method: 'PATCH', body, token }),
  submitEvent: (eventId, token) =>
    apiRequest(`/api/events/${eventId}/submit`, { method: 'POST', token }),
};

// Director (admin) event approval. Every call needs a director's JWT.
export const directorApi = {
  listPending: (token) => apiRequest('/api/events/pending', { token }),
  approveEvent: (eventId, token) =>
    apiRequest(`/api/events/${eventId}/approve`, { method: 'PATCH', token }),
  rejectEvent: (eventId, rejectionReason, token) =>
    apiRequest(`/api/events/${eventId}/reject`, {
      method: 'PATCH',
      body: { rejectionReason },
      token,
    }),
};