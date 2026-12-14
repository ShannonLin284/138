// Unit tests for the pure Whey Off helpers (no browser needed).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayNumber, previousSeed, seedFor } from '../public/js/games/whey-off/daily.js';
import { currentStreak, pickFurtherRun, summarizeRuns, titleFor, totalPoints } from '../public/js/games/whey-off/scoring.js';

const run = (seed, points) => ({ slot: `day-${seed}`, data: { seed, pickle: -1, log: points.map((p) => ({ s: p, p })) } });

test('day numbers and seeds', () => {
  assert.equal(dayNumber(20261214), 1);
  assert.equal(dayNumber(20270101), 19);
  assert.equal(previousSeed(20270101), 20261231);
  assert.equal(seedFor(new Date(2026, 1, 3)), 20260203);
});

test('totals and titles', () => {
  assert.equal(totalPoints([{ s: 90, p: 180 }, { s: 40, p: 40 }]), 220);
  assert.equal(titleFor(500), 'Big Cheese');
  assert.equal(titleFor(0), 'Whey, Whey Off');
});

test('streak counts back from today, or yesterday if today is not played yet', () => {
  assert.equal(currentStreak(new Set([20261214, 20261215, 20261216]), 20261216), 3);
  assert.equal(currentStreak(new Set([20261214, 20261215]), 20261216), 2);
  assert.equal(currentStreak(new Set([20261214]), 20261216), 0);
});

test('summary ignores unfinished days', () => {
  const stats = summarizeRuns([run(20261214, [100, 100, 100, 100, 100]), run(20261215, [50, 50, 50, 50, 50]), run(20261216, [90])], 20261216);
  assert.equal(stats.daysPlayed, 2);
  assert.equal(stats.best, 500);
  assert.equal(stats.average, 375);
  assert.equal(stats.streak, 2);
  assert.deepEqual(stats.recent.map((r) => r.seed), [20261215, 20261214]);
});

test('when a day is saved twice, the run that got further wins', () => {
  const partial = { ...run(20261214, [80]), updatedAt: '2026-12-15T00:00:00Z' };
  const finished = { ...run(20261214, [80, 80, 80, 80, 80]), updatedAt: '2026-12-14T00:00:00Z' };
  assert.equal(pickFurtherRun(partial, finished), finished);
});
