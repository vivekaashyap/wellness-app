// js/challenges.js
// Lists all challenges, lets the user join/leave, and opens a small modal
// to submit today's activity value toward a joined challenge.

let CURRENT_CHALLENGES = [];
let ACTIVE_CATEGORY_FILTER = 'All';

document.addEventListener('DOMContentLoaded', async () => {
  requireAuth();
  renderAppShell('challenges.html');
  await loadChallenges();

  document.querySelectorAll('.filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.filter-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      ACTIVE_CATEGORY_FILTER = chip.dataset.category;
      renderChallenges();
    });
  });

  document.getElementById('log-activity-form').addEventListener('submit', submitActivityForModal);
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-backdrop').addEventListener('click', (e) => {
    // Only close when the backdrop itself (not the modal box) was clicked
    if (e.target.id === 'modal-backdrop') closeModal();
  });
});

async function loadChallenges() {
  const grid = document.getElementById('challenges-grid');
  grid.innerHTML = Array(6).fill('<div class="card skeleton" style="height:190px;"></div>').join('');

  try {
    const res = await apiRequest('/challenges');
    CURRENT_CHALLENGES = res.data;
    renderChallenges();
  } catch (err) {
    showToast(err.message, 'error');
    grid.innerHTML = `<div class="empty-state card" style="grid-column:1/-1;"><h3>Could not load challenges</h3><p>${err.message}</p></div>`;
  }
}

function renderChallenges() {
  const grid = document.getElementById('challenges-grid');
  const list = CURRENT_CHALLENGES.filter(
    (c) => ACTIVE_CATEGORY_FILTER === 'All' || c.category === ACTIVE_CATEGORY_FILTER
  );

  if (list.length === 0) {
    grid.innerHTML = `<div class="empty-state card" style="grid-column:1/-1;"><h3>No challenges here</h3><p>Try a different category.</p></div>`;
    return;
  }

  grid.innerHTML = list.map(challengeCardTemplate).join('');

  // Wire up buttons after render
  grid.querySelectorAll('[data-join]').forEach((btn) => btn.addEventListener('click', () => joinChallenge(btn.dataset.join)));
  grid.querySelectorAll('[data-leave]').forEach((btn) => btn.addEventListener('click', () => leaveChallenge(btn.dataset.leave)));
  grid.querySelectorAll('[data-log]').forEach((btn) => btn.addEventListener('click', () => openModal(btn.dataset.log)));
}

function challengeCardTemplate(c) {
  const categoryClass = c.category.toLowerCase();
  const pct = c.targetValue ? Math.min(100, Math.round((c.progressValue / c.targetValue) * 100)) : 0;

  let actionHtml;
  if (c.completed) {
    actionHtml = `<div class="badge-completed">✓ Completed — ${c.pointsReward} pts earned</div>`;
  } else if (c.joined) {
    actionHtml = `
      <div class="card-actions">
        <button class="btn btn-primary btn-sm" data-log="${c._id}">Log Activity</button>
        <button class="btn btn-ghost btn-sm" data-leave="${c._id}">Leave</button>
      </div>`;
  } else {
    actionHtml = `<div class="card-actions"><button class="btn btn-primary btn-sm" data-join="${c._id}">Join Challenge</button></div>`;
  }

  return `
    <div class="challenge-card">
      <span class="category-pill ${categoryClass}"><span class="dot-ic"></span>${c.category}</span>
      <h3>${c.title}</h3>
      <p class="desc">${c.description}</p>
      ${
        c.joined
          ? `<div class="progress-bar-track"><div class="progress-bar-fill" style="width:${pct}%"></div></div>`
          : ''
      }
      <div class="meta-row">
        <span>${formatNumber(c.targetValue)} ${c.unit}</span>
        <span class="points">+${c.pointsReward} pts</span>
      </div>
      ${actionHtml}
    </div>`;
}

async function joinChallenge(id) {
  try {
    await apiRequest(`/challenges/join/${id}`, { method: 'POST' });
    showToast('Challenge joined!', 'success');
    await loadChallenges();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function leaveChallenge(id) {
  if (!confirm('Leave this challenge? Your progress on it will be removed.')) return;
  try {
    await apiRequest(`/challenges/leave/${id}`, { method: 'DELETE' });
    showToast('You left the challenge.', 'info');
    await loadChallenges();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

/* ------------------------------ Log activity modal ------------------------------ */

function openModal(challengeId) {
  const challenge = CURRENT_CHALLENGES.find((c) => c._id === challengeId);
  if (!challenge) return;

  document.getElementById('modal-challenge-id').value = challengeId;
  document.getElementById('modal-title').textContent = `Log activity — ${challenge.title}`;
  document.getElementById('modal-unit-hint').textContent = `Enter today's value in ${challenge.unit}`;
  document.getElementById('modal-value').value = '';
  document.getElementById('modal-backdrop').classList.add('show');
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.remove('show');
}

async function submitActivityForModal(e) {
  e.preventDefault();
  const challengeId = document.getElementById('modal-challenge-id').value;
  const value = Number(document.getElementById('modal-value').value);
  const submitBtn = e.target.querySelector('button[type="submit"]');

  if (!value || value <= 0) {
    showToast('Enter a value greater than 0', 'error');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting...';
  try {
    const res = await apiRequest('/activity', {
      method: 'POST',
      body: { challenge: challengeId, value },
    });

    if (res.data.suspicious) {
      showToast('Suspicious Activity Detected — this entry was logged but not counted toward progress.', 'warning');
    } else if (res.data.justCompleted) {
      showToast(`Challenge completed! +${res.data.pointsAwarded} points 🎉`, 'success');
    } else {
      showToast('Activity logged successfully', 'success');
    }

    closeModal();
    await loadChallenges();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit';
  }
}
