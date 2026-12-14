// Opens the SQLite database and makes sure the tables exist.
// SQLite keeps everything in a single file (data/138.db), so there is no
// separate database server to install or run.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const SCHEMA_FILE = new URL('./schema.sql', import.meta.url);
const IN_MEMORY = ':memory:';

/**
 * @param {string} file Path to the database file, or ":memory:" for tests.
 * @returns {DatabaseSync}
 */
export function openDatabase(file) {
  if (file !== IN_MEMORY) fs.mkdirSync(path.dirname(file), { recursive: true });

  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON;');
  if (file !== IN_MEMORY) db.exec('PRAGMA journal_mode = WAL;');
  db.exec(fs.readFileSync(SCHEMA_FILE, 'utf8'));
  return db;
}

/** Runs `work` inside a transaction: either every change lands, or none do. */
export function inTransaction(db, work) {
  db.exec('BEGIN');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export const nowIso = () => new Date().toISOString();
