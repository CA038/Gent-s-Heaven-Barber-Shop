import { Router } from 'express';
import {
  adjustCardPoints,
  getCardByCode,
  registerOrRecoverCard,
} from 'gents-heaven-backend';
import { requireAdminKey } from '../middleware/auth.js';

const router = Router();

router.post('/tarjetas', async (req, res, next) => {
  try {
    const { nombre, telefono, cumpleanos, ref } = req.body || {};
    const result = await registerOrRecoverCard({
      nombre,
      telefono,
      cumpleanos,
      ref,
    });
    res.status(result.existing ? 200 : 201).json(result);
  } catch (err) {
    if (err.message.includes('nombre') || err.message.includes('WhatsApp')) {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
});

router.get('/tarjetas/:codigo', async (req, res, next) => {
  try {
    const card = await getCardByCode(req.params.codigo);
    if (!card) {
      return res.status(404).json({ error: 'Tarjeta no encontrada.' });
    }
    return res.json(card);
  } catch (err) {
    return next(err);
  }
});

router.post('/tarjetas/:codigo/puntos', requireAdminKey, async (req, res, next) => {
  try {
    const { puntos, tipo, descripcion } = req.body || {};
    const updated = await adjustCardPoints(req.params.codigo, {
      puntos,
      tipo,
      descripcion,
    });
    return res.json(updated);
  } catch (err) {
    if (
      err.message.includes('puntos') ||
      err.message.includes('Puntos') ||
      err.message.includes('encontrada')
    ) {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
});

export default router;
