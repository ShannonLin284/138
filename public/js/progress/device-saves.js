// Saves kept in this browser's localStorage, for guests and offline play.
// Each save is one key: "138:save:<gameId>:<slot>" -> { data, updatedAt }.

const PREFIX = '138:save:';
const keyFor = (gameId, slot) => `${PREFIX}${gameId}:${slot}`;

function read(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && typeof value === 'object' && 'data' in value ? value : null;
  } catch {
    return null;
  }
}

function allKeys() {
  try {
    return Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((key) => key?.startsWith(PREFIX));
  } catch {
    return []; // storage blocked (some private modes)
  }
}

export const deviceSaves = {
  list(gameId) {
    const prefix = keyFor(gameId, '');
    return allKeys()
      .filter((key) => key.startsWith(prefix))
      .map((key) => ({ slot: key.slice(prefix.length), ...read(key) }))
      .filter((save) => save.data)
      .sort((a, b) => a.slot.localeCompare(b.slot));
  },

  get(gameId, slot) {
    const save = read(keyFor(gameId, slot));
    return save ? { slot, ...save } : null;
  },

  put(gameId, slot, data) {
    localStorage.setItem(keyFor(gameId, slot), JSON.stringify({ data, updatedAt: new Date().toISOString() }));
  },

  remove(gameId, slot) {
    try { localStorage.removeItem(keyFor(gameId, slot)); } catch { /* storage blocked */ }
  },

  /** Every game id that has at least one save on this device. */
  gameIds() {
    return [...new Set(allKeys().map((key) => key.slice(PREFIX.length).split(':')[0]))];
  },
};

/**
 * The first version of Whey Off stored finished days as "wheyoff:20261214".
 * Move those into the new format once, so nobody loses a day.
 */
export function migrateLegacySaves() {
  for (const key of (() => { try { return Object.keys(localStorage); } catch { return []; } })()) {
    const match = /^wheyoff:(\d{8})$/.exec(key);
    if (!match) continue;
    try {
      const old = JSON.parse(localStorage.getItem(key));
      const seed = Number(match[1]);
      if (old && Array.isArray(old.log)) {
        const slot = `day-${seed}`;
        if (!deviceSaves.get('whey-off', slot)) {
          deviceSaves.put('whey-off', slot, { seed, log: old.log, pickle: old.pickle ?? -1, done: old.log.length === 5 });
        }
      }
      localStorage.removeItem(key);
    } catch { /* leave anything odd where it is */ }
  }
}
