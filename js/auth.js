/**
 * Auth Module - Login, Registration, Auth Guard
 * Handles user authentication and session management
 */

import { auth as apiAuth, ApiError } from './api.js';
import {
  isValidEmail,
  validatePassword,
  showToast,
  setButtonLoading,
  createElement,
} from './utils.js';

const TOKEN_KEY = import.meta.env.VITE_TOKEN_STORAGE_KEY || 'lms_auth_token';
const USER_KEY = import.meta.env.VITE_USER_STORAGE_KEY || 'lms_user';

/**
 * Initialize auth module
 */
export function initAuth() {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');

  if (loginForm) {
    initLoginForm();
  }

  if (registerForm) {
    initRegisterForm();
  }

  // Auth guard for dashboard
  if (window.location.pathname.includes('dashboard')) {
    checkAuth();
  }
}

/**
 * Initialize login form
 */
function initLoginForm() {
  const form = document.getElementById('login-form');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    // Validation
    if (!email || !isValidEmail(email)) {
      showFieldError('email', 'Please enter a valid email address');
      return;
    }

    if (!password) {
      showFieldError('password', 'Password is required');
      return;
    }

    setButtonLoading(submitBtn, true);

    try {
      const response = await apiAuth.login(email, password);
      saveAuthData(response);
      showToast('Login successful!', 'success');
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 500);
    } catch (error) {
      handleAuthError(error);
    } finally {
      setButtonLoading(submitBtn, false);
    }
  });

  // Real-time validation
  emailInput.addEventListener('blur', () => {
    if (emailInput.value && !isValidEmail(emailInput.value)) {
      showFieldError('email', 'Invalid email address');
    } else {
      clearFieldError('email');
    }
  });

  passwordInput.addEventListener('blur', () => {
    if (passwordInput.value && passwordInput.value.length < 6) {
      showFieldError('password', 'Password must be at least 6 characters');
    } else {
      clearFieldError('password');
    }
  });
}

/**
 * Initialize registration form
 */
function initRegisterForm() {
  const form = document.getElementById('register-form');
  const nameInput = document.getElementById('name');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const passwordConfirmInput = document.getElementById('password-confirm');
  const roleSelect = document.getElementById('role');
  const termsCheckbox = document.getElementById('terms');
  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const passwordConfirm = passwordConfirmInput.value;
    const role = roleSelect.value;
    const termsAccepted = termsCheckbox.checked;

    // Validation
    let hasErrors = false;

    if (!name || name.length < 2) {
      showFieldError('name', 'Name must be at least 2 characters');
      hasErrors = true;
    }

    if (!email || !isValidEmail(email)) {
      showFieldError('email', 'Please enter a valid email address');
      hasErrors = true;
    }

    if (!password || password.length < 8) {
      showFieldError('password', 'Password must be at least 8 characters');
      hasErrors = true;
    }

    if (password !== passwordConfirm) {
      showFieldError('password-confirm', 'Passwords do not match');
      hasErrors = true;
    }

    if (!role) {
      showFieldError('role', 'Please select a user type');
      hasErrors = true;
    }

    if (!termsAccepted) {
      showFieldError('terms', 'You must accept the terms of service');
      hasErrors = true;
    }

    if (hasErrors) return;

    setButtonLoading(submitBtn, true);

    try {
      const response = await apiAuth.register(name, email, password, role);
      saveAuthData(response);
      showToast('Account created successfully!', 'success');
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 500);
    } catch (error) {
      handleAuthError(error);
    } finally {
      setButtonLoading(submitBtn, false);
    }
  });

  // Real-time validation
  passwordInput.addEventListener('change', () => {
    if (passwordConfirmInput.value) {
      if (passwordInput.value !== passwordConfirmInput.value) {
        showFieldError('password-confirm', 'Passwords do not match');
      } else {
        clearFieldError('password-confirm');
      }
    }
  });

  passwordConfirmInput.addEventListener('change', () => {
    if (passwordInput.value !== passwordConfirmInput.value) {
      showFieldError('password-confirm', 'Passwords do not match');
    } else {
      clearFieldError('password-confirm');
    }
  });
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated() {
  return !!localStorage.getItem(TOKEN_KEY);
}

/**
 * Get current user
 */
export function getCurrentUser() {
  const userData = localStorage.getItem(USER_KEY);
  return userData ? JSON.parse(userData) : null;
}

/**
 * Save authentication data
 */
function saveAuthData(response) {
  if (response.token) {
    localStorage.setItem(TOKEN_KEY, response.token);
  }
  if (response.user) {
    localStorage.setItem(USER_KEY, JSON.stringify(response.user));
  }
}

/**
 * Logout user
 */
export async function logout() {
  try {
    await apiAuth.logout();
  } catch {
    // Continue logout even if API call fails
  } finally {
    clearAuthData();
    window.location.href = 'index.html';
  }
}

/**
 * Clear authentication data
 */
function clearAuthData() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/**
 * Check authentication and redirect if needed
 */
function checkAuth() {
  if (!isAuthenticated()) {
    window.location.href = 'index.html';
  }
}

/**
 * Handle authentication errors
 */
function handleAuthError(error) {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) {
      showToast('Invalid email or password', 'error');
    } else if (error.status === 409) {
      showToast('Email already registered', 'error');
    } else if (error.status === 400) {
      const message = error.data?.message || 'Invalid request';
      showToast(message, 'error');
    } else {
      showToast('Authentication failed. Please try again.', 'error');
    }
  } else {
    showToast('Network error. Please try again.', 'error');
  }
}

/**
 * Show field error
 */
function showFieldError(fieldName, message) {
  const input = document.getElementById(fieldName);
  const errorEl = document.getElementById(`${fieldName}-error`);

  if (input) {
    input.classList.add('error');
  }

  if (errorEl) {
    errorEl.textContent = message;
  }
}

/**
 * Clear field error
 */
function clearFieldError(fieldName) {
  const input = document.getElementById(fieldName);
  const errorEl = document.getElementById(`${fieldName}-error`);

  if (input) {
    input.classList.remove('error');
  }

  if (errorEl) {
    errorEl.textContent = '';
  }
}

/**
 * Clear all errors
 */
function clearErrors() {
  const errorElements = document.querySelectorAll('.form-error');
  const inputElements = document.querySelectorAll('input.error, select.error, textarea.error');

  errorElements.forEach((el) => {
    el.textContent = '';
  });

  inputElements.forEach((el) => {
    el.classList.remove('error');
  });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAuth);
} else {
  initAuth();
}
