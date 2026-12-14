import { Router } from 'express';
import { isReady } from '../../config/db.js';
export const health = Router();
health.get('/', (req, res) => res.json({ success: true, data: { status: 'ok' } }));
health.get('/ready', (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (!isReady())
    return res
      .status(503)
      .json({ success: false, error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable' } });
  res.json({ success: true, data: { status: 'ready' } });
});
