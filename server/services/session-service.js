// Login sessions. When a player logs in we make a long random token, put it in
// a cookie, and keep a hash of it here. Each request sends the cookie back, and
// we look up the hash to find out who is playing.
import { createHash, randomBytes } from 'node:crypto';
import { nowIso } from '../db/database.js';

const TOKEN_BYTES = 32;
const DAY_MS = 24 * 60 * 60 * 1000;

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

export function createSessionService(db, { sessionDays }) {
  const statements = {
    insert: db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'),
    findActive: db.prepare('SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?'),
    remove: db.prepare('DELETE FROM sessions WHERE token_hash = ?'),
    removeExpired: db.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
  };

  /** Starts a session and returns the raw token (only the cookie ever holds it). */
  function start(userId) {
    const token = randomBytes(TOKEN_BYTES).toString('base64url');
    const expiresAt = new Date(Date.now() + sessionDays * DAY_MS);
    statements.insert.run(hashToken(token), userId, nowIso(), expiresAt.toISOString());
    return { token, expiresAt };
  }

  /** Returns the user id for a token, or null if it is unknown or expired. */
  function findUserId(token) {
    if (!token) return null;
    const row = statements.findActive.get(hashToken(token), nowIso());
    return row ? Number(row.user_id) : null;
  }

  function end(token) {
    if (token) statements.remove.run(hashToken(token));
  }

  function removeExpired() {
    statements.removeExpired.run(nowIso());
  }

  return { start, findUserId, end, removeExpired };
}
