// /api/me: read and edit your own profile.
import { Router } from 'express';
import { validateAvatar, validateDisplayName } from '../lib/validate.js';
import { requireUser } from '../middleware/session.js';

export function createProfileRouter({ users }) {
  const router = Router();
  router.use(requireUser);

  router.get('/', (req, res) => {
    res.json({ user: req.user });
  });

  // Send only the fields you want to change.
  router.patch('/', (req, res) => {
    const body = req.body ?? {};
    const changes = {
      displayName: body.displayName === undefined ? undefined : validateDisplayName(body.displayName),
      avatar: body.avatar === undefined ? undefined : validateAvatar(body.avatar),
    };
    res.json({ user: users.updateProfile(req.user.id, changes) });
  });

  return router;
}
