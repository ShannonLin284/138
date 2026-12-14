// /api/auth: sign up, log in, log out, and "who am I right now?"
import { Router } from 'express';
import { HttpError } from '../lib/http-error.js';
import { validateAvatar, validateDisplayName, validatePassword, validateUsername } from '../lib/validate.js';
import { SESSION_COOKIE, sessionCookieOptions } from '../middleware/session.js';

export function createAuthRouter({ users, sessions, config }) {
  const router = Router();

  function startSession(res, user) {
    const { token, expiresAt } = sessions.start(user.id);
    res.cookie(SESSION_COOKIE, token, sessionCookieOptions(config, expiresAt));
  }

  // Who is playing? Guests get { user: null } rather than an error.
  router.get('/session', (req, res) => {
    res.json({ user: req.user });
  });

  router.post('/signup', async (req, res) => {
    const body = req.body ?? {};
    const user = await users.register({
      username: validateUsername(body.username),
      password: validatePassword(body.password),
      displayName: validateDisplayName(body.displayName ?? body.username),
      avatar: validateAvatar(body.avatar ?? 'chz'),
    });
    startSession(res, user);
    res.status(201).json({ user });
  });

  router.post('/login', async (req, res) => {
    const { username, password } = req.body ?? {};
    const user =
      typeof username === 'string' && typeof password === 'string'
        ? await users.authenticate(username.trim(), password)
        : null;
    if (!user) throw new HttpError(401, 'wrong_login', 'That username and password don’t match.');
    startSession(res, user);
    res.json({ user });
  });

  router.post('/logout', (req, res) => {
    sessions.end(req.sessionToken);
    res.clearCookie(SESSION_COOKIE, sessionCookieOptions(config));
    res.status(204).end();
  });

  return router;
}
