import { Router } from 'express';
import { ensureSchema } from 'gents-heaven-backend';

const router = Router();

router.get('/health', async (_req, res, next) => {
  try {
    const sheets = await ensureSchema();
    res.json({ ok: true, sheets });
  } catch (err) {
    next(err);
  }
});

export default router;
