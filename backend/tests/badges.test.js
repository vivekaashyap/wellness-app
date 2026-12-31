const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { getEarnedBadges, BADGE_DEFINITIONS } = require('../utils/badges');

function earnedIds(stats) {
  return new Map(getEarnedBadges(stats).map((b) => [b.id, b.earned]));
}

describe('getEarnedBadges', () => {
  it('defines 7 badges', () => {
    assert.equal(BADGE_DEFINITIONS.length, 7);
  });

  it('earns nothing for a brand-new user', () => {
    const earned = earnedIds({ joinedCount: 0, completedCount: 0, totalPoints: 0, streak: 0 });
    assert.equal([...earned.values()].every(Boolean), false);
  });

  it('earns First Step on joining the first challenge', () => {
    const earned = earnedIds({ joinedCount: 1, completedCount: 0, totalPoints: 0, streak: 0 });
    assert.equal(earned.get('first_join'), true);
    assert.equal(earned.get('first_complete'), false);
  });

  it('earns completion and points badges at the right thresholds', () => {
    const earned = earnedIds({ joinedCount: 3, completedCount: 3, totalPoints: 1000, streak: 7 });
    assert.equal(earned.get('first_complete'), true);
    assert.equal(earned.get('triple_complete'), true);
    assert.equal(earned.get('points_500'), true);
    assert.equal(earned.get('points_1000'), true);
    assert.equal(earned.get('streak_3'), true);
    assert.equal(earned.get('streak_7'), true);
  });

  it('does not earn the 1000-point badge at 500 points', () => {
    const earned = earnedIds({ joinedCount: 1, completedCount: 1, totalPoints: 500, streak: 3 });
    assert.equal(earned.get('points_500'), true);
    assert.equal(earned.get('points_1000'), false);
    assert.equal(earned.get('streak_3'), true);
    assert.equal(earned.get('streak_7'), false);
  });
});
