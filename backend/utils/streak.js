// utils/streak.js
// Calculates a user's current daily activity streak: the number of
// consecutive calendar days (ending today or yesterday) on which the user
// logged at least one non-suspicious activity.

/**
 * @param {Date[]|string[]} activityDates - dates of the user's logged activities
 * @returns {number} current streak length in days (0 if broken/no activity)
 */
function calculateStreak(activityDates) {
  if (!activityDates || activityDates.length === 0) return 0;

  // Reduce to unique calendar days (YYYY-MM-DD), most recent first.
  const uniqueDays = new Set(
    activityDates.map((d) => new Date(d).toISOString().slice(0, 10))
  );
  const sortedDays = Array.from(uniqueDays).sort().reverse();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString().slice(0, 10);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);

  // If the most recent activity isn't today or yesterday, the streak is broken.
  if (sortedDays[0] !== todayStr && sortedDays[0] !== yesterdayStr) {
    return 0;
  }

  // Walk backwards day by day from the most recent activity, counting
  // consecutive days with no gaps.
  let streak = 0;
  const expected = new Date(sortedDays[0]);

  for (const day of sortedDays) {
    const expectedStr = expected.toISOString().slice(0, 10);
    if (day === expectedStr) {
      streak += 1;
      expected.setDate(expected.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

module.exports = { calculateStreak };
