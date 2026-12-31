const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { calculateStreak } = require('../utils/streak');

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

describe('calculateStreak', () => {
  it('returns 0 with no activity', () => {
    assert.equal(calculateStreak([]), 0);
    assert.equal(calculateStreak(), 0);
  });

  it('counts a single day today as 1', () => {
    assert.equal(calculateStreak([daysAgo(0)]), 1);
  });

  it('counts consecutive days ending today', () => {
    assert.equal(calculateStreak([daysAgo(0), daysAgo(1), daysAgo(2)]), 3);
  });

  it('counts consecutive days ending yesterday', () => {
    assert.equal(calculateStreak([daysAgo(1), daysAgo(2)]), 2);
  });

  it('stops at a gap', () => {
    // Today + 3 days ago: only today is consecutive.
    assert.equal(calculateStreak([daysAgo(0), daysAgo(3)]), 1);
  });

  it('returns 0 when the most recent activity is older than yesterday', () => {
    assert.equal(calculateStreak([daysAgo(5), daysAgo(6)]), 0);
  });

  it('counts duplicate entries on the same day once', () => {
    assert.equal(calculateStreak([daysAgo(0), daysAgo(0), daysAgo(1)]), 2);
  });
});
