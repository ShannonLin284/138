// Builds the Express app: wires the services into the routes.
// Kept separate from server.js so tests can build an app without opening a port.
import cookieParser from 'cookie-parser';
import express from 'express';
import { MAX_SAVE_BYTES } from './lib/validate.js';
import { apiNotFound, errorHandler } from './middleware/errors.js';
import { loadUser } from './middleware/session.js';
import { createAuthRouter } from './routes/auth-routes.js';
import { createProfileRouter } from './routes/profile-routes.js';
import { createSaveRouter } from './routes/save-routes.js';
import { createSaveService } from './services/save-service.js';
import { createSessionService } from './services/session-service.js';
import { createUserService } from './services/user-service.js';

export function createApp({ db, config }) {
  const services = {
    users: createUserService(db),
    sessions: createSessionService(db, config),
    saves: createSaveService(db),
    config,
  };

  const app = express();
  app.disable('x-powered-by');

  // API
  const api = express.Router();
  api.use(express.json({ limit: MAX_SAVE_BYTES * 2 }));
  api.use(cookieParser());
  api.use(loadUser(services));
  api.get('/health', (_req, res) => res.json({ ok: true }));
  api.use('/auth', createAuthRouter(services));
  api.use('/me', createProfileRouter(services));
  api.use('/games/:gameId/saves', createSaveRouter(services));
  api.use(apiNotFound);
  app.use('/api', api);

  // Frontend: index.html, css and js straight from the public folder.
  app.use(express.static(config.publicDir));

  app.use(errorHandler);
  return { app, services };
}
