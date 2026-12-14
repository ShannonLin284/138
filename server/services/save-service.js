// Saved game progress. The server doesn't need to understand a game's data:
// it stores one JSON object per (player, game, slot) and hands it back.
import { nowIso } from '../db/database.js';
import { HttpError } from '../lib/http-error.js';

export const MAX_SLOTS_PER_GAME = 1000;

const toSave = (row) => ({ slot: row.slot, data: JSON.parse(row.data), updatedAt: row.updated_at });

export function createSaveService(db) {
  const statements = {
    list: db.prepare('SELECT slot, data, updated_at FROM game_saves WHERE user_id = ? AND game_id = ? ORDER BY slot'),
    get: db.prepare('SELECT slot, data, updated_at FROM game_saves WHERE user_id = ? AND game_id = ? AND slot = ?'),
    count: db.prepare('SELECT COUNT(*) AS total FROM game_saves WHERE user_id = ? AND game_id = ?'),
    upsert: db.prepare(`
      INSERT INTO game_saves (user_id, game_id, slot, data, updated_at) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT (user_id, game_id, slot) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`),
    remove: db.prepare('DELETE FROM game_saves WHERE user_id = ? AND game_id = ? AND slot = ?'),
  };

  function list(userId, gameId) {
    return statements.list.all(userId, gameId).map(toSave);
  }

  function get(userId, gameId, slot) {
    const row = statements.get.get(userId, gameId, slot);
    return row ? toSave(row) : null;
  }

  /** Creates or replaces one save. `json` is already-validated JSON text. */
  function put(userId, gameId, slot, json) {
    const isNew = !statements.get.get(userId, gameId, slot);
    if (isNew && statements.count.get(userId, gameId).total >= MAX_SLOTS_PER_GAME) {
      throw new HttpError(409, 'too_many_saves', 'This game has too many saves already.');
    }
    statements.upsert.run(userId, gameId, slot, json, nowIso());
    return get(userId, gameId, slot);
  }

  /** Returns true if something was deleted. */
  function remove(userId, gameId, slot) {
    return statements.remove.run(userId, gameId, slot).changes > 0;
  }

  return { list, get, put, remove };
}
