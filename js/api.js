/**
 * API Module - Fetch wrapper with error handling
 * Handles all HTTP requests to the backend
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';
const API_TIMEOUT = import.meta.env.VITE_API_TIMEOUT || 10000;

/**
 * Make an API request
 * @param {string} endpoint - API endpoint (e.g., '/auth/login')
 * @param {Object} options - Request options
 * @returns {Promise<Object>} Response data
 */
export async function apiRequest(endpoint, options = {}) {
  const {
    method = 'GET',
    body = null,
    headers = {},
    includeAuth = true,
  } = options;

  const token = localStorage.getItem(import.meta.env.VITE_TOKEN_STORAGE_KEY || 'lms_auth_token');

  const defaultHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (includeAuth && token) {
    defaultHeaders.Authorization = `Bearer ${token}`;
  }

  const config = {
    method,
    headers: defaultHeaders,
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  // Add timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...config,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new ApiError(
        `API Error: ${response.status}`,
        response.status,
        await getResponseBody(response)
      );
    }

    return await response.json();
  } catch (error) {
    clearTimeout(timeoutId);

    if (error instanceof ApiError) {
      throw error;
    }

    if (error.name === 'AbortError') {
      throw new ApiError('Request timeout', 408, null);
    }

    throw new ApiError('Network error', 0, null);
  }
}

/**
 * Get response body safely
 * @param {Response} response
 * @returns {Promise<Object|null>}
 */
async function getResponseBody(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

/**
 * Custom API Error class
 */
export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

/**
 * Auth endpoints
 */
export const auth = {
  login: (email, password) =>
    apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
      includeAuth: false,
    }),

  register: (name, email, password, role) =>
    apiRequest('/auth/register', {
      method: 'POST',
      body: { name, email, password, role },
      includeAuth: false,
    }),

  logout: () =>
    apiRequest('/auth/logout', { method: 'POST' }),

  getCurrentUser: () =>
    apiRequest('/auth/me'),

  refreshToken: () =>
    apiRequest('/auth/refresh', { method: 'POST', includeAuth: false }),
};

/**
 * Course endpoints
 */
export const courses = {
  getAll: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/courses${query ? '?' + query : ''}`);
  },

  getById: (id) =>
    apiRequest(`/courses/${id}`),

  enroll: (courseId) =>
    apiRequest(`/courses/${courseId}/enroll`, { method: 'POST' }),

  getProgress: (courseId) =>
    apiRequest(`/courses/${courseId}/progress`),
};

/**
 * Quiz endpoints
 */
export const quizzes = {
  getAll: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/quizzes${query ? '?' + query : ''}`);
  },

  getById: (id) =>
    apiRequest(`/quizzes/${id}`),

  submit: (quizId, answers) =>
    apiRequest(`/quizzes/${quizId}/submit`, {
      method: 'POST',
      body: { answers },
    }),

  getResults: (quizId) =>
    apiRequest(`/quizzes/${quizId}/results`),
};

/**
 * Assignment endpoints
 */
export const assignments = {
  getAll: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/assignments${query ? '?' + query : ''}`);
  },

  getById: (id) =>
    apiRequest(`/assignments/${id}`),

  submit: (assignmentId, formData) =>
    apiRequest(`/assignments/${assignmentId}/submit`, {
      method: 'POST',
      body: formData,
      headers: { 'Content-Type': 'application/json' },
    }),
};

/**
 * Attendance endpoints
 */
export const attendance = {
  getAll: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/attendance${query ? '?' + query : ''}`);
  },

  markPresent: (sessionId) =>
    apiRequest(`/attendance/${sessionId}/mark-present`, { method: 'POST' }),

  getReport: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/attendance/report${query ? '?' + query : ''}`);
  },
};

/**
 * Forum endpoints
 */
export const forum = {
  getPosts: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/forum/posts${query ? '?' + query : ''}`);
  },

  getPost: (id) =>
    apiRequest(`/forum/posts/${id}`),

  createPost: (title, content, courseId) =>
    apiRequest('/forum/posts', {
      method: 'POST',
      body: { title, content, courseId },
    }),

  replyToPost: (postId, content) =>
    apiRequest(`/forum/posts/${postId}/replies`, {
      method: 'POST',
      body: { content },
    }),
};
