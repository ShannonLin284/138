// Pure scoring and stats helpers for Whey Off: no DOM, easy to test.
import { previousSeed } from './daily.js';

export const ROUND_COUNT = 5;

const TITLES = [[450, 'Big Cheese'], [360, 'Sharp Cheddar'], [260, 'Mild and Steady'], [160, 'Processed Slice'], [0, 'Whey, Whey Off']];

/** log is one { s: raw score, p: points after the pickle } per round played. */
export const totalPoints = (log) => log.reduce((sum, round) => sum + round.p, 0);
export const titleFor = (total) => TITLES.find(([min]) => total >= min)[1];

/** Is this a well-formed Whey Off save? (Old or hand-edited data can be odd.) */
export function isValidRun(data) {
  return !!data && Array.isArray(data.log) && data.log.length <= ROUND_COUNT &&
    data.log.every((round) => Number.isFinite(round?.s) && Number.isFinite(round?.p));
}

export const isFinishedRun = (data) => isValidRun(data) && data.log.length === ROUND_COUNT;

/** When the same day is saved twice (device and account), keep the one that got further. */
export function pickFurtherRun(a, b) {
  const progressOf = (save) => (isValidRun(save.data) ? save.data.log.length : -1);
  if (progressOf(a) !== progressOf(b)) return progressOf(a) > progressOf(b) ? a : b;
  return a.updatedAt >= b.updatedAt ? a : b;
}

/**
 * Turns a list of saves into profile stats.
 * @param {{slot: string, data: object}[]} saves
 * @param {number} today today's seed, e.g. 20261214
 */
export function summarizeRuns(saves, today) {
  const finished = saves
    .map((save) => save.data)
    .filter(isFinishedRun)
    .map((run) => ({ seed: run.seed, total: totalPoints(run.log), pickled: run.pickle >= 0 }))
    .sort((a, b) => b.seed - a.seed);

  const totals = finished.map((run) => run.total);
  const best = totals.length ? Math.max(...totals) : 0;

  return {
    daysPlayed: finished.length,
    best,
    bestTitle: totals.length ? titleFor(best) : null,
    average: totals.length ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length) : 0,
    streak: currentStreak(new Set(finished.map((run) => run.seed)), today),
    recent: finished.slice(0, 7).map((run) => ({ ...run, title: titleFor(run.total) })),
  };
}

/** Days in a row, counting back from today (or from yesterday if today isn't done yet). */
export function currentStreak(playedSeeds, today) {
  let seed = playedSeeds.has(today) ? today : previousSeed(today);
  let streak = 0;
  while (playedSeeds.has(seed)) {
    streak += 1;
    seed = previousSeed(seed);
  }
  return streak;
}
