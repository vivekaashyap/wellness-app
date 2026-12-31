// js/leaderboard.js

// Fetches and renders the ranked leaderboard table, highlighting the
// logged-in user's own row.

document.addEventListener('DOMContentLoaded', async () => {
  requireAuth();

  renderAppShell('leaderboard.html');

  await loadLeaderboard();
});

async function loadLeaderboard() {
  const tbody = document.getElementById('leaderboard-body');

  const user = Auth.getUser();

  try {
    const res = await apiRequest('/leaderboard');

    const rows = res.data;

    // Paginated endpoint: total is the full leaderboard size, rows is this page.
    const total = typeof res.total === 'number' ? res.total : rows.length;

    document.getElementById('your-rank-banner').textContent = res.currentUserRank
      ? `You're currently ranked #${res.currentUserRank} of ${total}`
      : 'Join a challenge and log activity to enter the leaderboard';

    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4"><div class="empty-state"><h3>No rankings yet</h3><p>Be the first to earn points.</p></div></td></tr>`;

      return;
    }

    tbody.innerHTML = rows
      .map((r) => {
        const isYou = user && r.userId === user._id;

        const rankClass = r.rank === 1 ? 'gold' : r.rank === 2 ? 'silver' : r.rank === 3 ? 'bronze' : '';

        return `
        <tr class="${isYou ? 'is-you' : ''}">
          <td><span class="rank-badge ${rankClass}">${r.rank}</span></td>

          <td>
            <div class="lb-name-cell">
              <div class="avatar" style="width:30px;height:30px;font-size:12px;">${r.name.charAt(0).toUpperCase()}</div>

              <span>${r.name}${isYou ? ' <span class="muted">(You)</span>' : ''}</span>
            </div>
          </td>

          <td><strong>${formatNumber(r.totalPoints)}</strong></td>

          <td>${r.completedChallenges}</td>
        </tr>`;
      })
      .join('');
  } catch (err) {
    showToast(err.message, 'error');

    tbody.innerHTML = `<tr><td colspan="4"><div class="empty-state"><h3>Could not load leaderboard</h3></div></td></tr>`;
  }
}
