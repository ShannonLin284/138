// Starts the 138 server: run `npm start` from the project folder.
import { createApp } from './app.js';
import { config } from './config.js';
import { openDatabase } from './db/database.js';

const HOUR_MS = 60 * 60 * 1000;

const db = openDatabase(config.databaseFile);
const { app, services } = createApp({ db, config });

services.sessions.removeExpired();
const cleanup = setInterval(() => services.sessions.removeExpired(), HOUR_MS);

const server = app.listen(config.port, () => {
  console.log(`\n  🧀 138 is cooking at http://localhost:${config.port}`);
  console.log(`     database: ${config.databaseFile}\n`);
});

// Close cleanly on Ctrl+C so the database file is never left half-written.
function shutdown() {
  clearInterval(cleanup);
  server.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
