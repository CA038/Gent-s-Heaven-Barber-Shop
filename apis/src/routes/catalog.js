import { Router } from 'express';
import { getCatalogFromSheets } from 'gents-heaven-backend';

const router = Router();

router.get('/catalogo', async (_req, res, next) => {
  try {
    const data = await getCatalogFromSheets();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

export default router;
