// Dates and dice for the daily puzzle. A day is a "seed" number like 20261214,
// so everyone who plays on the same date gets the same five cheeses.

const LAUNCH_DAY = new Date(2026, 11, 14, 12); // Day 1 of Whey Off
const DAY_MS = 864e5;

/** A small, fast seeded random number generator (mulberry32). Returns 0..1. */
export function rng(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export const seedFor = (date) => date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
export const todaySeed = () => seedFor(new Date());

/** 20261214 -> a Date at noon that day (noon dodges daylight-saving edges). */
export const dateFromSeed = (seed) => new Date(Math.floor(seed / 10000), Math.floor(seed / 100) % 100 - 1, seed % 100, 12);

export const previousSeed = (seed) => seedFor(new Date(dateFromSeed(seed).getTime() - DAY_MS));

/** "Day 1" was 14 Dec 2026. */
export const dayNumber = (seed = todaySeed()) => Math.round((dateFromSeed(seed) - LAUNCH_DAY) / DAY_MS) + 1;

export const slotForSeed = (seed) => `day-${seed}`;
