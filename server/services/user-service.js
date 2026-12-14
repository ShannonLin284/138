// Everything about player accounts: creating them, logging in, editing them.
// Routes call these functions; only this file writes SQL for the users table.
import { nowIso } from '../db/database.js';
import { conflict } from '../lib/http-error.js';
import { hashPassword, verifyPassword } from '../lib/passwords.js';

/** The shape of a user that is safe to send to the browser (no password hash). */
export function toPublicUser(row) {
  return {
    id: Number(row.id),
    username: row.username,
    displayName: row.display_name,
    avatar: row.avatar,
    createdAt: row.created_at,
  };
}

const isUniqueViolation = (error) => /UNIQUE constraint failed/i.test(error?.message ?? '');

export function createUserService(db) {
  const statements = {
    insert: db.prepare(
      'INSERT INTO users (username, display_name, avatar, password_hash, created_at) VALUES (?, ?, ?, ?, ?)',
    ),
    findById: db.prepare('SELECT * FROM users WHERE id = ?'),
    findByUsername: db.prepare('SELECT * FROM users WHERE username = ?'),
    updateProfile: db.prepare('UPDATE users SET display_name = ?, avatar = ? WHERE id = ?'),
  };

  // A real hash of nothing, so logging in as an unknown user takes as long as
  // logging in with a wrong password (no hint about which usernames exist).
  const decoyHash = hashPassword('not-a-real-password');

  async function register({ username, password, displayName, avatar }) {
    if (statements.findByUsername.get(username)) {
      throw conflict('That username is taken. Try another one.', 'username_taken');
    }
    const passwordHash = await hashPassword(password);
    try {
      const { lastInsertRowid } = statements.insert.run(username, displayName, avatar, passwordHash, nowIso());
      return findById(lastInsertRowid);
    } catch (error) {
      // Two people grabbed the same name at the same moment.
      if (isUniqueViolation(error)) throw conflict('That username is taken. Try another one.', 'username_taken');
      throw error;
    }
  }

  /** Returns the user if the username and password match, otherwise null. */
  async function authenticate(username, password) {
    const row = statements.findByUsername.get(username);
    if (!row) {
      await verifyPassword(password, await decoyHash);
      return null;
    }
    return (await verifyPassword(password, row.password_hash)) ? toPublicUser(row) : null;
  }

  function findById(id) {
    const row = statements.findById.get(id);
    return row ? toPublicUser(row) : null;
  }

  function updateProfile(id, { displayName, avatar }) {
    const current = findById(id);
    if (!current) return null;
    statements.updateProfile.run(displayName ?? current.displayName, avatar ?? current.avatar, id);
    return findById(id);
  }

  return { register, authenticate, findById, updateProfile };
}
