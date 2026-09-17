// js/profile.js
// Loads the logged-in user's profile and lets them update their display name.

document.addEventListener('DOMContentLoaded', async () => {
  requireAuth();
  renderAppShell('profile.html');
  await loadProfile();

  document.getElementById('profile-form').addEventListener('submit', handleSave);
});

async function loadProfile() {
  try {
    const res = await apiRequest('/profile');
    const p = res.data;

    document.getElementById('profile-avatar').textContent = p.name.charAt(0).toUpperCase();
    document.getElementById('profile-name-display').textContent = p.name;
    document.getElementById('profile-email-display').textContent = p.email;
    document.getElementById('profile-points').textContent = formatNumber(p.totalPoints);
    document.getElementById('profile-completed').textContent = p.challengesCompleted;
    document.getElementById('profile-member-since').textContent = formatDate(p.memberSince);

    document.getElementById('profile-name-input').value = p.name;
    document.getElementById('profile-email-input').value = p.email;
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleSave(e) {
  e.preventDefault();
  hideProfileError();

  const name = document.getElementById('profile-name-input').value.trim();
  const btn = e.target.querySelector('button[type="submit"]');

  if (name.length < 2) {
    showProfileError('Name must be at least 2 characters');
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Saving...';
  try {
    const res = await apiRequest('/profile', { method: 'PUT', body: { name } });

    // Keep the locally stored user object (used for the sidebar avatar/name) in sync.
    const stored = Auth.getUser();
    if (stored) {
      stored.name = res.data.name;
      Auth.setSession(Auth.getToken(), stored);
    }

    showToast('Profile updated', 'success');
    await loadProfile();
    renderAppShell('profile.html'); // refresh sidebar initials/name
  } catch (err) {
    showProfileError(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save Changes';
  }
}

function showProfileError(message) {
  const el = document.getElementById('profile-error');
  el.textContent = message;
  el.classList.add('show');
}

function hideProfileError() {
  document.getElementById('profile-error').classList.remove('show');
}
