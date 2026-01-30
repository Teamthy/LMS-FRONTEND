/**
 * Dashboard Module - Main dashboard logic
 * Handles dashboard initialization, navigation, and component rendering
 */

import { logout, getCurrentUser, isAuthenticated } from './auth.js';
import { courses as apiCourses, ApiError } from './api.js';
import {
  showToast,
  formatDate,
  formatTimeRemaining,
  createElement,
  showModal,
  hideModal,
  debounce,
} from './utils.js';

/**
 * Initialize dashboard
 */
export function initDashboard() {
  if (!isAuthenticated()) {
    window.location.href = 'index.html';
    return;
  }

  setupUserInfo();
  setupNavigation();
  setupMobileMenu();
  setupTabNavigation();
  setupModalControls();
  setupLogout();
  loadDashboardData();
}

/**
 * Setup user information
 */
function setupUserInfo() {
  const user = getCurrentUser();

  if (!user) {
    window.location.href = 'index.html';
    return;
  }

  const userName = document.getElementById('user-name');
  const userRole = document.getElementById('user-role');
  const userAvatar = document.getElementById('user-avatar');
  const welcomeName = document.getElementById('welcome-name');
  const roleBadge = document.getElementById('role-badge');

  if (userName) userName.textContent = user.name || 'User';
  if (userRole) userRole.textContent = capitalize(user.role || 'Student');
  if (userAvatar) userAvatar.textContent = getInitials(user.name);
  if (welcomeName) welcomeName.textContent = user.name?.split(' ')[0] || 'User';
  if (roleBadge) roleBadge.textContent = capitalize(user.role || 'Student');
}

/**
 * Setup navigation
 */
function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');

  navItems.forEach((item) => {
    item.addEventListener('click', (e) => {
      if (item.tagName === 'BUTTON') return; // Skip logout button

      e.preventDefault();

      // Remove active class from all items
      navItems.forEach((nav) => nav.classList.remove('active'));

      // Add active class to clicked item
      item.classList.add('active');

      // Close mobile menu
      const sidebar = document.getElementById('sidebar');
      if (sidebar) {
        sidebar.classList.remove('active');
      }
    });
  });
}

/**
 * Setup mobile menu
 */
function setupMobileMenu() {
  const toggleBtn = document.getElementById('sidebar-toggle');
  const sidebar = document.getElementById('sidebar');

  if (!toggleBtn || !sidebar) return;

  // Show toggle button on mobile
  const checkMobile = () => {
    if (window.innerWidth <= 1023) {
      toggleBtn.style.display = 'inline-flex';
    } else {
      toggleBtn.style.display = 'none';
      sidebar.classList.remove('active');
    }
  };

  checkMobile();
  window.addEventListener('resize', debounce(checkMobile, 250));

  // Toggle sidebar
  toggleBtn.addEventListener('click', () => {
    sidebar.classList.toggle('active');
  });

  // Close sidebar when clicking outside
  document.addEventListener('click', (e) => {
    if (!sidebar.contains(e.target) && !toggleBtn.contains(e.target)) {
      sidebar.classList.remove('active');
    }
  });
}

/**
 * Setup tab navigation
 */
function setupTabNavigation() {
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tabName = btn.dataset.tab;

      // Remove active class from all
      tabButtons.forEach((b) => b.classList.remove('active'));
      tabContents.forEach((content) => content.classList.add('hidden'));

      // Add active class to clicked
      btn.classList.add('active');
      btn.style.borderBottomColor = 'var(--color-primary)';
      btn.style.color = 'var(--color-primary)';

      // Update other buttons
      tabButtons.forEach((b) => {
        if (b !== btn) {
          b.style.borderBottomColor = 'transparent';
          b.style.color = 'var(--color-text-secondary)';
        }
      });

      // Show selected tab
      const tabContent = document.getElementById(`${tabName}-tab`);
      if (tabContent) {
        tabContent.classList.remove('hidden');
      }
    });
  });
}

/**
 * Setup modal controls
 */
function setupModalControls() {
  const modals = document.querySelectorAll('.modal-backdrop');

  modals.forEach((modal) => {
    const closeBtn = modal.querySelector('.modal-close');
    const closeFooterBtn = modal.querySelector('[id$="-close"]');

    const closeModal = () => {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    };

    if (closeBtn) {
      closeBtn.addEventListener('click', closeModal);
    }

    if (closeFooterBtn) {
      closeFooterBtn.addEventListener('click', closeModal);
    }

    // Close on backdrop click
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('active')) {
        closeModal();
      }
    });
  });
}

/**
 * Setup logout
 */
function setupLogout() {
  const logoutBtn = document.getElementById('logout-btn');

  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      if (confirm('Are you sure you want to logout?')) {
        await logout();
      }
    });
  }
}

/**
 * Load dashboard data
 */
async function loadDashboardData() {
  try {
    const coursesData = await apiCourses.getAll({ limit: 10 });
    renderCoursesGrid(coursesData);
    renderAssignmentsTable();
    renderAnnouncements();
  } catch (error) {
    handleError(error);
  }
}

/**
 * Render courses grid
 */
function renderCoursesGrid(courses) {
  const container = document.getElementById('courses-list');
  if (!container) return;

  if (!courses || courses.length === 0) {
    container.innerHTML =
      '<div class="alert alert-info" style="grid-column: 1 / -1;">No courses enrolled yet. <a href="#">Browse courses</a></div>';
    return;
  }

  const html = courses
    .map(
      (course) => `
    <div class="card" style="cursor: pointer; display: flex; flex-direction: column; gap: var(--space-md);" 
         onclick="showCourseModal('${course.id}', '${escapeSingleQuote(course.title)}')">
      <div>
        <div style="height: 150px; background-color: var(--color-bg-tertiary); border-radius: var(--radius-md); margin-bottom: var(--space-md);"></div>
        <h4 style="margin-bottom: var(--space-sm);">${course.title}</h4>
        <p style="margin: 0; font-size: var(--font-size-sm); color: var(--color-text-secondary);">${course.instructor || 'Instructor'}</p>
      </div>
      <div style="margin-top: auto;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-sm);">
          <span style="font-size: var(--font-size-sm); color: var(--color-text-secondary);">Progress</span>
          <span style="font-weight: var(--font-weight-semibold); color: var(--color-primary);">${course.progress || 0}%</span>
        </div>
        <div class="progress">
          <div class="progress-bar" style="width: ${course.progress || 0}%;"></div>
        </div>
      </div>
    </div>
  `
    )
    .join('');

  container.innerHTML = html;
}

/**
 * Show course modal
 */
window.showCourseModal = function (courseId, courseTitle) {
  const modal = document.getElementById('course-modal');
  const title = document.getElementById('course-modal-title');
  const body = document.getElementById('course-modal-body');

  if (!modal || !title || !body) return;

  title.textContent = courseTitle;
  body.innerHTML = `
    <div class="flex flex-col gap-lg">
      <div>
        <h4 style="margin-bottom: var(--space-md);">Course Overview</h4>
        <p>This is your course content. You can view lessons, submit assignments, and take quizzes here.</p>
      </div>
      <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--space-lg);">
        <div>
          <div style="font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-bottom: var(--space-sm);">Lessons</div>
          <div style="font-size: var(--font-size-2xl); font-weight: bold;">12</div>
        </div>
        <div>
          <div style="font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-bottom: var(--space-sm);">Completed</div>
          <div style="font-size: var(--font-size-2xl); font-weight: bold;">8</div>
        </div>
      </div>
    </div>
  `;

  showModal('course-modal');
};

/**
 * Render assignments table
 */
function renderAssignmentsTable() {
  const container = document.getElementById('assignments-list');
  if (!container) return;

  const assignments = [
    {
      id: 1,
      title: 'Chapter 1 Summary',
      course: 'Introduction to Web Development',
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      status: 'pending',
    },
    {
      id: 2,
      title: 'CSS Project',
      course: 'Advanced CSS',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: 'pending',
    },
    {
      id: 3,
      title: 'Quiz Review',
      course: 'JavaScript Basics',
      dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      status: 'overdue',
    },
  ];

  const html = assignments
    .map(
      (assignment) => `
    <tr>
      <td>${assignment.title}</td>
      <td>${assignment.course}</td>
      <td>${formatDate(assignment.dueDate)}</td>
      <td>
        <span class="badge badge-${assignment.status === 'overdue' ? 'error' : 'warning'}">
          ${assignment.status === 'overdue' ? 'Overdue' : 'Pending'}
        </span>
      </td>
    </tr>
  `
    )
    .join('');

  container.innerHTML = html;
}

/**
 * Render announcements
 */
function renderAnnouncements() {
  const container = document.getElementById('announcements-list');
  if (!container) return;

  const announcements = [
    {
      id: 1,
      title: 'Welcome to LMS',
      content: 'Welcome to our Learning Management System. Get started by exploring the courses available.',
      date: new Date(),
      author: 'Admin',
    },
    {
      id: 2,
      title: 'Maintenance Notice',
      content: 'System maintenance scheduled for this weekend.',
      date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      author: 'System',
    },
  ];

  const html = announcements
    .map(
      (announcement) => `
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: start; gap: var(--space-lg);">
        <div style="flex: 1;">
          <h4 style="margin-bottom: var(--space-sm);">${announcement.title}</h4>
          <p style="margin-bottom: var(--space-md);">${announcement.content}</p>
          <div style="display: flex; gap: var(--space-md); font-size: var(--font-size-sm); color: var(--color-text-tertiary);">
            <span>${announcement.author}</span>
            <span>${formatDate(announcement.date, 'short')}</span>
          </div>
        </div>
      </div>
    </div>
  `
    )
    .join('');

  container.innerHTML = html;
}

/**
 * Handle errors
 */
function handleError(error) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      showToast('Session expired. Please login again.', 'error');
      window.location.href = 'index.html';
    } else {
      showToast('Failed to load dashboard data', 'error');
    }
  } else {
    showToast('Network error. Please try again.', 'error');
  }
}

/**
 * Helper: Get user initials
 */
function getInitials(name) {
  if (!name) return 'U';
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

/**
 * Helper: Capitalize string
 */
function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Helper: Escape single quotes for HTML attributes
 */
function escapeSingleQuote(str) {
  return str.replace(/'/g, "\\'");
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDashboard);
} else {
  initDashboard();
}
