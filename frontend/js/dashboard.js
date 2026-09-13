// js/dashboard.js
// Populates the dashboard: stat cards, animated progress rings for active
// challenges, and a short recent-activity list.

document.addEventListener('DOMContentLoaded', async () => {
  requireAuth();
  renderAppShell('dashboard.html');
  await loadDashboard();
});

async function loadDashboard() {
  const grid = document.getElementById('active-challenges-grid');
  const recentList = document.getElementById('recent-activity-list');

  try {
    const res = await apiRequest('/dashboard');
    const d = res.data;

    document.getElementById('greeting-name').textContent = d.name.split(' ')[0];
    document.getElementById('stat-points').textContent = formatNumber(d.totalPoints);
    document.getElementById('stat-rank').textContent = `#${d.leaderboardPosition}`;
    document.getElementById('stat-active').textContent = d.activeChallenges.filter((c) => !c.completed).length;
    document.getElementById('stat-completed').textContent = d.completedChallengesCount;

    // --- Active challenge progress rings ---
    if (d.activeChallenges.length === 0) {
      grid.innerHTML = `
        <div class="empty-state card" style="grid-column: 1/-1;">
          <h3>No challenges joined yet</h3>
          <p>Head over to Challenges to pick one and start tracking your progress.</p>
          <a class="btn btn-primary" style="width:auto; display:inline-flex; margin-top:8px;" href="challenges.html">Browse Challenges</a>
        </div>`;
    } else {
      grid.innerHTML = d.activeChallenges
        .map((c) => progressCardTemplate(c))
        .join('');

      // Animate rings in after paint so the CSS transition on stroke-dashoffset plays
      requestAnimationFrame(() => {
        document.querySelectorAll('.ring-fill[data-target-offset]').forEach((el) => {
          el.style.strokeDashoffset = el.dataset.targetOffset;
        });
      });
    }

    // --- Recent activity ---
    if (d.recentActivity.length === 0) {
      recentList.innerHTML = `<p class="muted">No activity logged yet.</p>`;
    } else {
      recentList.innerHTML = `
        <table class="activity-table">
          <thead><tr><th>Date</th><th>Challenge</th><th>Value</th><th>Status</th></tr></thead>
          <tbody>
            ${d.recentActivity
              .map(
                (a) => `
              <tr class="${a.suspiciousFlag ? 'suspicious' : ''}">
                <td>${formatDate(a.date)}</td>
                <td>${a.challenge ? a.challenge.title : 'Unknown'}</td>
                <td>${formatNumber(a.value)}</td>
                <td>${a.suspiciousFlag ? '<span class="suspicious-tag">⚠ Flagged</span>' : '<span class="muted">Counted</span>'}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>`;
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function progressCardTemplate(c) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (c.progressPercent / 100) * circumference;
  const categoryClass = c.category.toLowerCase();

  return `
    <div class="card progress-card">
      <div class="ring-wrap">
        <svg viewBox="0 0 108 108">
          <circle class="ring-track" cx="54" cy="54" r="${radius}" />
          <circle
            class="ring-fill ${categoryClass}"
            cx="54" cy="54" r="${radius}"
            stroke-dasharray="${circumference}"
            stroke-dashoffset="${circumference}"
            data-target-offset="${offset}"
          />
        </svg>
        <div class="ring-center">
          <span class="pct">${c.progressPercent}%</span>
          <span class="lbl">${c.completed ? 'Done' : 'Progress'}</span>
        </div>
      </div>
      <div class="info">
        <span class="category-pill ${categoryClass}"><span class="dot-ic"></span>${c.category}</span>
        <h4>${c.title}</h4>
        <div class="sub">${formatNumber(c.progressValue)} / ${formatNumber(c.targetValue)} ${c.unit}</div>
      </div>
    </div>`;
}
