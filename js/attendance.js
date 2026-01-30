/**
 * Attendance Module - Attendance tracking logic
 * Handles attendance marking and reporting
 */

import { attendance as apiAttendance, ApiError } from './api.js';
import { showToast, formatDate, createElement } from './utils.js';

/**
 * Initialize attendance module
 */
export function initAttendance() {
  setupEventListeners();
  loadAttendanceData();
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
  // Attendance buttons
  const markPresentBtns = document.querySelectorAll('[data-action="mark-present"]');
  markPresentBtns.forEach((btn) => {
    btn.addEventListener('click', handleMarkPresent);
  });

  // View report button
  const reportBtn = document.querySelector('[data-action="view-report"]');
  if (reportBtn) {
    reportBtn.addEventListener('click', handleViewReport);
  }
}

/**
 * Load attendance data
 */
async function loadAttendanceData() {
  try {
    const data = await apiAttendance.getAll();
    renderAttendanceList(data);
  } catch (error) {
    handleError(error);
  }
}

/**
 * Mark attendance as present
 */
async function handleMarkPresent(e) {
  const btn = e.target;
  const sessionId = btn.dataset.sessionId;

  if (!sessionId) {
    showToast('Session ID not found', 'error');
    return;
  }

  btn.disabled = true;

  try {
    await apiAttendance.markPresent(sessionId);
    showToast('Attendance marked successfully', 'success');
    btn.textContent = 'Present';
    btn.classList.add('disabled');
  } catch (error) {
    handleError(error);
    btn.disabled = false;
  }
}

/**
 * View attendance report
 */
async function handleViewReport() {
  try {
    const report = await apiAttendance.getReport();
    showAttendanceReport(report);
  } catch (error) {
    handleError(error);
  }
}

/**
 * Render attendance list
 */
function renderAttendanceList(attendanceList) {
  const container = document.getElementById('attendance-list');
  if (!container) return;

  if (!attendanceList || attendanceList.length === 0) {
    container.innerHTML =
      '<div class="alert alert-info">No attendance sessions available</div>';
    return;
  }

  const html = attendanceList
    .map(
      (item) => `
    <div class="card">
      <div class="flex items-center justify-between gap-lg">
        <div>
          <h4 style="margin-bottom: var(--space-sm);">${item.course || 'Class Session'}</h4>
          <p style="margin-bottom: var(--space-xs); font-size: var(--font-size-sm);">
            ${formatDate(item.date, 'long')} at ${formatTime(item.time)}
          </p>
          <p style="margin: 0; font-size: var(--font-size-sm); color: var(--color-text-tertiary);">
            Status: <span class="badge ${item.status === 'present' ? 'badge-success' : 'badge-warning'}">
              ${item.status || 'Pending'}
            </span>
          </p>
        </div>
        <div>
          ${item.status !== 'present' ? `<button class="btn btn-primary" data-action="mark-present" data-session-id="${item.id}">Mark Present</button>` : '<span class="badge badge-success">✓ Present</span>'}
        </div>
      </div>
    </div>
  `
    )
    .join('');

  container.innerHTML = html;

  // Re-attach event listeners
  const markPresentBtns = container.querySelectorAll('[data-action="mark-present"]');
  markPresentBtns.forEach((btn) => {
    btn.addEventListener('click', handleMarkPresent);
  });
}

/**
 * Show attendance report modal
 */
function showAttendanceReport(report) {
  const modal = document.getElementById('attendance-modal');
  if (!modal) {
    showToast('Report modal not found', 'error');
    return;
  }

  const content = document.getElementById('attendance-report-content');
  if (content) {
    content.innerHTML = renderReportContent(report);
  }

  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

/**
 * Render report content
 */
function renderReportContent(report) {
  const percentage = report.totalSessions > 0
    ? Math.round((report.presentCount / report.totalSessions) * 100)
    : 0;

  return `
    <div class="flex flex-col gap-lg">
      <div class="card" style="background: linear-gradient(135deg, var(--color-primary) 0%, var(--color-primary-dark) 100%); color: white; border: none;">
        <h3 style="color: white; margin-bottom: var(--space-md);">Attendance Overview</h3>
        <div style="font-size: var(--font-size-3xl); font-weight: bold; margin-bottom: var(--space-sm);">${percentage}%</div>
        <p style="color: rgba(255, 255, 255, 0.9); margin: 0;">
          ${report.presentCount} of ${report.totalSessions} sessions attended
        </p>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div style="color: var(--color-text-secondary); font-size: var(--font-size-sm); margin-bottom: var(--space-md);">Present</div>
          <div style="font-size: var(--font-size-2xl); font-weight: bold; color: var(--color-success);">${report.presentCount}</div>
        </div>
        <div class="card">
          <div style="color: var(--color-text-secondary); font-size: var(--font-size-sm); margin-bottom: var(--space-md);">Absent</div>
          <div style="font-size: var(--font-size-2xl); font-weight: bold; color: var(--color-error);">${report.absentCount}</div>
        </div>
      </div>

      ${report.details ? `
        <div class="card">
          <h4 style="margin-bottom: var(--space-lg);">Details by Course</h4>
          <table>
            <thead>
              <tr>
                <th>Course</th>
                <th>Attended</th>
                <th>Percentage</th>
              </tr>
            </thead>
            <tbody>
              ${report.details.map((detail) => `
                <tr>
                  <td>${detail.course}</td>
                  <td>${detail.present}/${detail.total}</td>
                  <td>${Math.round((detail.present / detail.total) * 100)}%</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}
    </div>
  `;
}

/**
 * Format time string
 */
function formatTime(time) {
  if (!time) return '';
  const [hours, minutes] = time.split(':');
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minutes} ${ampm}`;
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
      showToast(error.data?.message || 'Failed to load attendance data', 'error');
    }
  } else {
    showToast('Network error. Please try again.', 'error');
  }
}

// Export for use in other modules
export { handleMarkPresent, handleViewReport, renderAttendanceList };
