// js/activity.js
// Standalone activity submission form + filterable activity history table.

let JOINED_CHALLENGES_CACHE = [];

document.addEventListener('DOMContentLoaded', async () => {
  requireAuth();
  renderAppShell('activity.html');

  await populateChallengeSelect();
  await loadHistory();

  document.getElementById('activity-form').addEventListener('submit', handleSubmit);
  document.getElementById('filter-form').addEventListener('submit', (e) => {
    e.preventDefault();
    loadHistory();
  });
  document.getElementById('clear-filters').addEventListener('click', () => {
    document.getElementById('filter-from').value = '';
    document.getElementById('filter-to').value = '';
    document.getElementById('filter-challenge').value = '';
    loadHistory();
  });
});

async function populateChallengeSelect() {
  const select = document.getElementById('activity-challenge');
  const filterSelect = document.getElementById('filter-challenge');
  try {
    const res = await apiRequest('/challenges');
    JOINED_CHALLENGES_CACHE = res.data.filter((c) => c.joined && !c.completed);

    if (JOINED_CHALLENGES_CACHE.length === 0) {
      select.innerHTML = `<option value="">No active challenges joined</option>`;
      document.getElementById('activity-submit-btn').disabled = true;
    } else {
      select.innerHTML = JOINED_CHALLENGES_CACHE
        .map((c) => `<option value="${c._id}" data-unit="${c.unit}">${c.title}</option>`)
        .join('');
      updateUnitHint();
    }

    filterSelect.innerHTML =
      `<option value="">All challenges</option>` +
      res.data.map((c) => `<option value="${c._id}">${c.title}</option>`).join('');

    select.addEventListener('change', updateUnitHint);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function updateUnitHint() {
  const select = document.getElementById('activity-challenge');
  const opt = select.options[select.selectedIndex];
  const unit = opt ? opt.dataset.unit : 'units';
  document.getElementById('activity-unit-hint').textContent = `Value in ${unit}`;
}

async function handleSubmit(e) {
  e.preventDefault();
  const challengeId = document.getElementById('activity-challenge').value;
  const value = Number(document.getElementById('activity-value').value);
  const date = document.getElementById('activity-date').value;
  const btn = document.getElementById('activity-submit-btn');

  if (!challengeId) {
    showToast('Select a challenge first', 'error');
    return;
  }
  if (!value || value <= 0) {
    showToast('Enter a value greater than 0', 'error');
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Submitting...';
  try {
    const res = await apiRequest('/activity', {
      method: 'POST',
      body: { challenge: challengeId, value, date: date || undefined },
    });

    if (res.data.suspicious) {
      showToast('Suspicious Activity Detected — entry logged but not counted', 'warning');
    } else if (res.data.justCompleted) {
      showToast(`Challenge completed! +${res.data.pointsAwarded} points 🎉`, 'success');
    } else {
      showToast('Activity logged successfully', 'success');
    }

    document.getElementById('activity-value').value = '';
    document.getElementById('activity-date').value = '';
    await loadHistory();
    await populateChallengeSelect();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Submit Activity';
  }
}

async function loadHistory() {
  const tbody = document.getElementById('history-body');
  const from = document.getElementById('filter-from').value;
  const to = document.getElementById('filter-to').value;
  const challenge = document.getElementById('filter-challenge').value;

  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  if (challenge) params.set('challenge', challenge);

  tbody.innerHTML = `<tr><td colspan="5"><div class="skeleton" style="height:120px;"></div></td></tr>`;

  try {
    const res = await apiRequest(`/activity/history?${params.toString()}`);
    const activities = res.data;

    if (activities.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><h3>No activity found</h3><p>Try adjusting your filters or log a new entry.</p></div></td></tr>`;
      return;
    }

    tbody.innerHTML = activities
      .map(
        (a) => `
      <tr class="${a.suspiciousFlag ? 'suspicious' : ''}">
        <td>${formatDate(a.date)}</td>
        <td>${a.challenge ? a.challenge.title : 'Deleted challenge'}</td>
        <td>${a.challenge ? a.challenge.category : '—'}</td>
        <td>${formatNumber(a.value)}</td>
        <td>${
          a.suspiciousFlag
            ? `<span class="suspicious-tag" title="${(a.suspiciousReasons || []).join('; ')}">⚠ Suspicious Activity Detected</span>`
            : '<span class="muted">Counted</span>'
        }</td>
      </tr>`
      )
      .join('');
  } catch (err) {
    showToast(err.message, 'error');
    tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><h3>Could not load history</h3></div></td></tr>`;
  }
}
