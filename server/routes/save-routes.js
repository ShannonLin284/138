// /api/games/:gameId/saves: your saved progress for one game.
import { Router } from 'express';
import { notFound } from '../lib/http-error.js';
import { validateGameId, validateSaveData, validateSlot } from '../lib/validate.js';
import { requireUser } from '../middleware/session.js';

export function createSaveRouter({ saves }) {
  // mergeParams lets this router see :gameId from the path it is mounted on.
  const router = Router({ mergeParams: true });
  router.use(requireUser);
  router.use((req, _res, next) => {
    req.gameId = validateGameId(req.params.gameId);
    next();
  });

  router.get('/', (req, res) => {
    res.json({ saves: saves.list(req.user.id, req.gameId) });
  });

  router.get('/:slot', (req, res) => {
    const save = saves.get(req.user.id, req.gameId, validateSlot(req.params.slot));
    if (!save) throw notFound('No save in that slot yet.');
    res.json({ save });
  });

  router.put('/:slot', (req, res) => {
    const slot = validateSlot(req.params.slot);
    const json = validateSaveData(req.body?.data);
    res.json({ save: saves.put(req.user.id, req.gameId, slot, json) });
  });

  router.delete('/:slot', (req, res) => {
    const removed = saves.remove(req.user.id, req.gameId, validateSlot(req.params.slot));
    if (!removed) throw notFound('No save in that slot yet.');
    res.status(204).end();
  });

  return router;
}
