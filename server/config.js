// All of the server's settings in one place. Each one can be changed with an
// environment variable (see .env.example), so nothing is hard-coded elsewhere.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const config = Object.freeze({
  port: Number(process.env.PORT) || 3138,
  databaseFile: path.resolve(rootDir, process.env.DATABASE_FILE || 'data/138.db'),
  publicDir: path.join(rootDir, 'public'),
  isProduction: process.env.NODE_ENV === 'production',
  sessionDays: 30,
});
