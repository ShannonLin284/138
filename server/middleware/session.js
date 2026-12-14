// Works out who is making each request, from the session cookie.
import { unauthorized } from '../lib/http-error.js';

export const SESSION_COOKIE = 'sid';

/** Sets req.user to the logged-in player, or null for guests. */
export function loadUser({ sessions, users }) {
  return (req, _res, next) => {
    req.sessionToken = req.cookies?.[SESSION_COOKIE] ?? null;
    const userId = sessions.findUserId(req.sessionToken);
    req.user = userId ? users.findById(userId) : null;
    next();
  };
}

/** Put this in front of any route that only logged-in players may use. */
export function requireUser(req, _res, next) {
  if (!req.user) return next(unauthorized());
  next();
}

export function sessionCookieOptions({ isProduction }, expiresAt) {
  return {
    httpOnly: true, // page scripts can't read it, so a bad script can't steal it
    sameSite: 'lax', // other websites can't make requests with it
    secure: isProduction, // only sent over https once deployed
    path: '/',
    ...(expiresAt ? { expires: expiresAt } : {}),
  };
}
