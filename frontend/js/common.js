// js/common.js

// Shared helpers used across every page: API calls, auth/token handling,
// toast notifications, and the sidebar/bottom-nav shell.

// Relative API base: works when the Express backend serves the frontend
// (locally on localhost:5000 and on Railway). Override with
// window.WELLNESS_API_BASE if the API lives on a different origin.
const API_BASE = window.WELLNESS_API_BASE || '/api';

/* ---------------------------- Token storage ---------------------------- */

const Auth = {
  getToken: () => localStorage.getItem('wc_token'),

  getUser: () => {
    try {
      return JSON.parse(localStorage.getItem('wc_user') || 'null');
    } catch {
      return null;
    }
  },

  setSession: (token, user) => {
    localStorage.setItem('wc_token', token);

    localStorage.setItem('wc_user', JSON.stringify(user));
  },

  clearSession: () => {
    localStorage.removeItem('wc_token');

    localStorage.removeItem('wc_user');
  },

  isLoggedIn: () => Boolean(localStorage.getItem('wc_token')),
};

// Guard for pages that require login: redirect to login.html if no token.
function requireAuth() {
  if (!Auth.isLoggedIn()) {
    window.location.href = 'login.html';
  }
}

// Guard for auth pages: if already logged in, skip straight to dashboard.
function redirectIfLoggedIn() {
  if (Auth.isLoggedIn()) {
    window.location.href = 'dashboard.html';
  }
}

/* ------------------------------ API wrapper ----------------------------- */

/**
 * Thin fetch wrapper: attaches JWT, parses JSON, and normalizes errors.
 * Automatically logs the user out and redirects on a 401 (expired/invalid token).
 */
async function apiRequest(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };

  if (auth) {
    const token = Auth.getToken();

    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (networkErr) {
    throw new Error('Network error - please check your connection and that the server is running.');
  }

  let data = {};

  try {
    data = await response.json();
  } catch {
    // Non-JSON response, fall through with empty data
  }

  if (response.status === 401 && auth) {
    Auth.clearSession();

    window.location.href = 'login.html';

    return;
  }

  if (!response.ok) {
    const message = data.message || `Request failed (${response.status})`;

    const err = new Error(message);

    err.details = data.errors;

    throw err;
  }

  return data;
}

/* -------------------------------- Toasts -------------------------------- */

function ensureToastRoot() {
  let root = document.getElementById('toast-root');

  if (!root) {
    root = document.createElement('div');

    root.id = 'toast-root';

    document.body.appendChild(root);
  }

  return root;
}

/**
 * Shows a small toast notification.
 *
 * @param {string} message
 * @param {'success'|'error'|'warning'|'info'} type
 */
function showToast(message, type = 'info') {
  const root = ensureToastRoot();

  const toast = document.createElement('div');

  toast.className = `toast ${type}`;

  toast.textContent = message;

  root.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';

    toast.style.transition = 'opacity 0.3s ease';

    setTimeout(() => toast.remove(), 300);
  }, 4200);
}

/* --------------------------------- Nav ---------------------------------- */

const NAV_ITEMS = [
  { href: 'dashboard.html', label: 'Dashboard', icon: 'home' },
  { href: 'challenges.html', label: 'Challenges', icon: 'target' },
  { href: 'leaderboard.html', label: 'Leaderboard', icon: 'trophy' },
  { href: 'activity.html', label: 'Activity Log', icon: 'list' },
];

const NAV_ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" />',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="0.9" fill="currentColor" stroke="none"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 5H4a3 3 0 0 0 3 4"/><path d="M17 5h3a3 3 0 0 1-3 4"/><path d="M9 21h6"/><path d="M12 14v7"/>',
  list: '<path d="M8 6h12"/><path d="M8 12h12"/><path d="M8 18h12"/><path d="M4 6h.01"/><path d="M4 12h.01"/><path d="M4 18h.01"/>',
};

function iconSvg(name, size = 17) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" 
stroke-linejoin="round">${NAV_ICONS[name] || ''}</svg>`;
}

/**
 * Renders the sidebar (desktop), mobile top bar, and mobile bottom nav
 * into the #app-shell-nav-slot placeholders that each app page defines.
 *
 * @param {string} activeHref - which nav item to mark active
 */
function renderAppShell(activeHref) {
  const user = Auth.getUser();

  const initials = user && user.name ? user.name.trim().charAt(0).toUpperCase() : '?';

  const sidebarSlot = document.getElementById('sidebar-slot');

  if (sidebarSlot) {
    sidebarSlot.innerHTML = `
      <div class="sidebar-brand">Vitality<span class="dot">.</span></div>

      <ul class="nav-list">
        ${NAV_ITEMS.map(
          (item) => `
          <li>
            <a class="nav-link ${item.href === activeHref ? 'active' : ''}" href="${item.href}">
              ${iconSvg(item.icon)}<span>${item.label}</span>
            </a>
          </li>`
        ).join('')}
      </ul>

      <div class="sidebar-user">
        <div class="avatar">${initials}</div>

        <div class="who">
          <div class="name">${user ? user.name : 'Guest'}</div>

          <button class="logout-link" id="logout-btn">Log out</button>
        </div>
      </div>
    `;
  }

  const topbarSlot = document.getElementById('mobile-topbar-slot');

  if (topbarSlot) {
    topbarSlot.innerHTML = `
      <span class="brand">Vitality<span style="color: var(--gold)">.</span></span>

      <button class="logout-link" id="logout-btn-mobile" style="font-weight:600;">Log out</button>
    `;
  }

  const bottomNavSlot = document.getElementById('mobile-bottomnav-slot');

  if (bottomNavSlot) {
    bottomNavSlot.innerHTML = NAV_ITEMS.map(
      (item) => `
      <a href="${item.href}" class="${item.href === activeHref ? 'active' : ''}">
        ${iconSvg(item.icon, 19)}

        <span>${item.label.split(' ')[0]}</span>
      </a>`
    ).join('');
  }

  const logoutBtn = document.getElementById('logout-btn');

  const logoutBtnMobile = document.getElementById('logout-btn-mobile');

  [logoutBtn, logoutBtnMobile].forEach((btn) => {
    if (btn) btn.addEventListener('click', handleLogout);
  });
}

async function handleLogout() {
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } catch {
    // Logout is best-effort client-side; ignore network errors here.
  }

  Auth.clearSession();

  window.location.href = 'login.html';
}

/* ------------------------------ Formatting ------------------------------ */

function formatDate(dateStr) {
  const d = new Date(dateStr);

  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatNumber(n) {
  return new Intl.NumberFormat().format(n);
}

const CATEGORY_UNIT_FALLBACK = {
  Walking: 'steps',
  Hydration: 'liters',
  Meditation: 'minutes',
  Exercise: 'minutes',
};
