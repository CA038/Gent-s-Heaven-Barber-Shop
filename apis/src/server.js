import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';

import healthRouter from './routes/health.js';
import catalogRouter from './routes/catalog.js';
import cardsRouter from './routes/cards.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../backend/.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env'), override: true });

const app = express();
const port = Number(process.env.PORT || 3001);
const corsOrigin = process.env.CORS_ORIGIN || '*';

app.use(cors({ origin: corsOrigin === '*' ? true : corsOrigin.split(',') }));
app.use(express.json({ limit: '100kb' }));

app.use('/api', healthRouter);
app.use('/api', catalogRouter);
app.use('/api', cardsRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada.' });
});

app.use((err, _req, res, _next) => {
  console.error('[API Error]', err);
  res.status(500).json({
    error: err.message || 'Error interno del servidor.',
  });
});

app.listen(port, () => {
  console.log(`Gent's Heaven API escuchando en http://localhost:${port}`);
});
