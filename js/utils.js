/**
 * Utils Module - Helper functions
 * Reusable utilities for the application
 */

/**
 * Validate email format
 * @param {string} email
 * @returns {boolean}
 */
export function isValidEmail(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

/**
 * Validate password strength
 * @param {string} password
 * @returns {Object} { isValid, score, feedback }
 */
export function validatePassword(password) {
  if (!password) return { isValid: false, score: 0, feedback: 'Password is required' };
  if (password.length < 8) return { isValid: false, score: 1, feedback: 'Minimum 8 characters' };

  let score = 1;
  const feedback = [];

  if (/[A-Z]/.test(password)) score++;
  else feedback.push('Add uppercase letters');

  if (/[a-z]/.test(password)) score++;
  else feedback.push('Add lowercase letters');

  if (/[0-9]/.test(password)) score++;
  else feedback.push('Add numbers');

  if (/[!@#$%^&*]/.test(password)) score++;
  else feedback.push('Add special characters');

  return {
    isValid: score >= 3,
    score,
    feedback: feedback.length ? feedback.join(', ') : 'Strong password',
  };
}

/**
 * Format date to readable string
 * @param {Date|string} date
 * @param {string} format - 'short', 'long', 'time'
 * @returns {string}
 */
export function formatDate(date, format = 'short') {
  const d = new Date(date);

  if (isNaN(d.getTime())) return 'Invalid date';

  const options = {
    short: { month: 'short', day: 'numeric', year: 'numeric' },
    long: { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' },
    time: { hour: '2-digit', minute: '2-digit', hour12: true },
  };

  return d.toLocaleDateString('en-US', options[format] || options.short);
}

/**
 * Format time remaining
 * @param {Date|string} deadline
 * @returns {string}
 */
export function formatTimeRemaining(deadline) {
  const now = new Date();
  const d = new Date(deadline);
  const diff = d - now;

  if (diff < 0) return 'Overdue';

  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d remaining`;
  if (hours > 0) return `${hours}h remaining`;
  if (minutes > 0) return `${minutes}m remaining`;
  return `${seconds}s remaining`;
}

/**
 * Debounce function
 * @param {Function} func
 * @param {number} wait
 * @returns {Function}
 */
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Throttle function
 * @param {Function} func
 * @param {number} limit
 * @returns {Function}
 */
export function throttle(func, limit) {
  let inThrottle;
  return function (...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

/**
 * Deep clone object
 * @param {Object} obj
 * @returns {Object}
 */
export function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime());
  if (obj instanceof Array) return obj.map((item) => deepClone(item));
  if (obj instanceof Object) {
    const cloned = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        cloned[key] = deepClone(obj[key]);
      }
    }
    return cloned;
  }
}

/**
 * Safely get nested object value
 * @param {Object} obj
 * @param {string} path - 'user.profile.name'
 * @param {*} defaultValue
 * @returns {*}
 */
export function getNestedValue(obj, path, defaultValue = null) {
  const keys = path.split('.');
  let result = obj;

  for (const key of keys) {
    if (result && typeof result === 'object' && key in result) {
      result = result[key];
    } else {
      return defaultValue;
    }
  }

  return result;
}

/**
 * Check if element is in viewport
 * @param {HTMLElement} element
 * @returns {boolean}
 */
export function isInViewport(element) {
  const rect = element.getBoundingClientRect();
  return (
    rect.top >= 0 &&
    rect.left >= 0 &&
    rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
    rect.right <= (window.innerWidth || document.documentElement.clientWidth)
  );
}

/**
 * Scroll element into view
 * @param {HTMLElement} element
 * @param {boolean} smooth
 */
export function scrollIntoView(element, smooth = true) {
  element.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' });
}

/**
 * Add event listener with cleanup
 * @param {HTMLElement} element
 * @param {string} event
 * @param {Function} handler
 * @returns {Function} Cleanup function
 */
export function on(element, event, handler) {
  element.addEventListener(event, handler);
  return () => element.removeEventListener(event, handler);
}

/**
 * Create element with attributes and content
 * @param {string} tag
 * @param {Object} attrs
 * @param {string|Array} content
 * @returns {HTMLElement}
 */
export function createElement(tag, attrs = {}, content = '') {
  const el = document.createElement(tag);

  Object.entries(attrs).forEach(([key, value]) => {
    if (key === 'className') {
      el.className = value;
    } else if (key === 'style' && typeof value === 'object') {
      Object.assign(el.style, value);
    } else if (key.startsWith('data-')) {
      el.setAttribute(key, value);
    } else if (key === 'aria-label' || key.startsWith('aria-')) {
      el.setAttribute(key, value);
    } else {
      el[key] = value;
    }
  });

  if (content) {
    if (Array.isArray(content)) {
      content.forEach((item) => {
        if (typeof item === 'string') {
          el.appendChild(document.createTextNode(item));
        } else if (item instanceof HTMLElement) {
          el.appendChild(item);
        }
      });
    } else {
      el.innerHTML = content;
    }
  }

  return el;
}

/**
 * Show toast notification
 * @param {string} message
 * @param {string} type - 'success', 'error', 'info', 'warning'
 * @param {number} duration - Milliseconds
 */
export function showToast(message, type = 'info', duration = 3000) {
  const container = document.getElementById('notifications-container') || createNotificationsContainer();

  const toast = createElement('div', {
    className: `alert alert-${type} slide-in-right`,
    style: {
      pointerEvents: 'auto',
      minWidth: '300px',
      maxWidth: '400px',
    },
  });

  const content = createElement('div', { style: { flex: 1 } }, message);
  const closeBtn = createElement('button', {
    className: 'alert-close',
    innerHTML: '&times;',
    'aria-label': 'Close notification',
  });

  closeBtn.addEventListener('click', () => {
    toast.remove();
  });

  toast.appendChild(content);
  toast.appendChild(closeBtn);
  container.appendChild(toast);

  if (duration > 0) {
    setTimeout(() => {
      toast.remove();
    }, duration);
  }

  return toast;
}

/**
 * Create notifications container if it doesn't exist
 */
function createNotificationsContainer() {
  const container = createElement('div', {
    id: 'notifications-container',
    style: {
      position: 'fixed',
      top: '1rem',
      right: '1rem',
      zIndex: '600',
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem',
      pointerEvents: 'none',
    },
  });

  document.body.appendChild(container);
  return container;
}

/**
 * Show modal
 * @param {string} modalId
 */
export function showModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
}

/**
 * Hide modal
 * @param {string} modalId
 */
export function hideModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
}

/**
 * Set loading state on button
 * @param {HTMLButtonElement} btn
 * @param {boolean} isLoading
 */
export function setButtonLoading(btn, isLoading) {
  if (isLoading) {
    btn.disabled = true;
    btn.classList.add('loading');
  } else {
    btn.disabled = false;
    btn.classList.remove('loading');
  }
}

/**
 * Format bytes to readable size
 * @param {number} bytes
 * @returns {string}
 */
export function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Capitalize string
 * @param {string} str
 * @returns {string}
 */
export function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Sleep function for async operations
 * @param {number} ms
 * @returns {Promise}
 */
export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
