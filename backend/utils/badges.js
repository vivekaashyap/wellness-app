// utils/badges.js
// Defines achievement badges and computes which ones a user has earned,
// based on stats gathered by the dashboard controller. Badges are computed
// on the fly (not stored in the DB) - this keeps the schema simple and
// avoids needing a migration every time a new badge is added.

const BADGE_DEFINITIONS = [
  {
    id: 'first_join',
    title: 'First Step',
    icon: '🌱',
    description: 'Joined your first challenge',
    check: (stats) => stats.joinedCount >= 1,
  },
  {
    id: 'first_complete',
    title: 'Getting Started',
    icon: '🎯',
    description: 'Completed your first challenge',
    check: (stats) => stats.completedCount >= 1,
  },
  {
    id: 'triple_complete',
    title: 'On Fire',
    icon: '🔥',
    description: 'Completed 3 challenges',
    check: (stats) => stats.completedCount >= 3,
  },
  {
    id: 'points_500',
    title: 'Rising Star',
    icon: '⭐',
    description: 'Earned 500+ points',
    check: (stats) => stats.totalPoints >= 500,
  },
  {
    id: 'points_1000',
    title: 'Century Club',
    icon: '🏆',
    description: 'Earned 1000+ points',
    check: (stats) => stats.totalPoints >= 1000,
  },
  {
    id: 'streak_3',
    title: 'Consistent',
    icon: '📅',
    description: '3-day activity streak',
    check: (stats) => stats.streak >= 3,
  },
  {
    id: 'streak_7',
    title: 'Week Warrior',
    icon: '💪',
    description: '7-day activity streak',
    check: (stats) => stats.streak >= 7,
  },
];

/**
 * Returns every badge definition annotated with whether the given user
 * stats have earned it.
 * @param {{joinedCount:number, completedCount:number, totalPoints:number, streak:number}} stats
 */
function getEarnedBadges(stats) {
  return BADGE_DEFINITIONS.map((b) => ({
    id: b.id,
    title: b.title,
    icon: b.icon,
    description: b.description,
    earned: Boolean(b.check(stats)),
  }));
}

module.exports = { getEarnedBadges, BADGE_DEFINITIONS };
