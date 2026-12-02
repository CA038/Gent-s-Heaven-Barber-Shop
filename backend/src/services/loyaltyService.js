import crypto from 'node:crypto';
import { appendRow, getRows, updateRow } from '../config/sheets.js';

function normalizePhone(phone) {
  return String(phone || '').replace(/\D/g, '');
}

function generateCardCode(existingCodes) {
  let code = '';
  do {
    const num = crypto.randomInt(10000, 99999);
    code = `GH-${num}`;
  } while (existingCodes.has(code));
  return code;
}

function toPublicCard(row) {
  return {
    codigo: row.codigo,
    nombre: row.nombre,
    telefono: row.telefono,
    cumpleanos: row.cumpleanos || null,
    puntos: Number(row.puntos || 0),
    referido_por: row.referido_por || null,
    creado_en: row.creado_en,
  };
}

/**
 * Registra una tarjeta nueva o recupera una existente por número de WhatsApp.
 */
export async function registerOrRecoverCard({ nombre, telefono, cumpleanos = '', ref = '' }) {
  const cleanName = String(nombre || '').trim();
  const cleanPhone = normalizePhone(telefono);

  if (cleanName.length < 2) {
    throw new Error('El nombre debe tener al menos 2 caracteres.');
  }
  if (cleanPhone.length < 7) {
    throw new Error('El número de WhatsApp no es válido.');
  }

  const rows = await getRows('Tarjetas');
  const existing = rows.find((r) => normalizePhone(r.telefono) === cleanPhone);
  if (existing) {
    return { existing: true, card: toPublicCard(existing) };
  }

  const existingCodes = new Set(rows.map((r) => r.codigo));
  const code = generateCardCode(existingCodes);
  const now = new Date().toISOString();

  const refCode = String(ref || '').trim().toUpperCase();
  const referrer = refCode && refCode !== code
    ? rows.find((r) => r.codigo.toUpperCase() === refCode)
    : null;

  const initialPoints = referrer ? 50 : 0;

  const newCard = {
    codigo: code,
    nombre: cleanName,
    telefono: cleanPhone,
    cumpleanos: cumpleanos || '',
    puntos: initialPoints,
    referido_por: referrer ? referrer.codigo : '',
    creado_en: now,
  };

  await appendRow('Tarjetas', newCard);

  if (referrer) {
    await appendRow('Movimientos', {
      id: crypto.randomUUID(),
      codigo_tarjeta: code,
      tipo: 'BIENVENIDA_REFERIDO',
      puntos: 50,
      descripcion: `Bono de bienvenida por invitación de ${referrer.nombre}`,
      fecha: now,
    });

    const updatedReferrerPoints = Number(referrer.puntos || 0) + 100;
    await updateRow('Tarjetas', referrer._rowNumber, {
      ...referrer,
      puntos: updatedReferrerPoints,
    });

    await appendRow('Movimientos', {
      id: crypto.randomUUID(),
      codigo_tarjeta: referrer.codigo,
      tipo: 'REFERIDO',
      puntos: 100,
      descripcion: `Invitó a ${cleanName} (${code})`,
      fecha: now,
    });
  }

  return { existing: false, card: toPublicCard(newCard) };
}

/**
 * Obtiene una tarjeta por su código y sus últimos movimientos.
 */
export async function getCardByCode(codigo) {
  const cleanCode = String(codigo || '').trim().toUpperCase();
  const cards = await getRows('Tarjetas');
  const found = cards.find((r) => r.codigo.toUpperCase() === cleanCode);
  if (!found) return null;

  const movements = (await getRows('Movimientos'))
    .filter((m) => m.codigo_tarjeta.toUpperCase() === cleanCode)
    .map((m) => ({
      id: m.id,
      tipo: m.tipo,
      puntos: Number(m.puntos || 0),
      descripcion: m.descripcion,
      fecha: m.fecha,
    }))
    .reverse();

  return {
    ...toPublicCard(found),
    movimientos: movements.slice(0, 20),
  };
}

/**
 * Suma o canjea puntos de una tarjeta existente.
 */
export async function adjustCardPoints(codigo, { puntos, tipo = 'VISITA', descripcion = '' }) {
  const cleanCode = String(codigo || '').trim().toUpperCase();
  const delta = Number(puntos);
  if (!Number.isFinite(delta) || delta === 0) {
    throw new Error('La cantidad de puntos debe ser un número distinto de 0.');
  }

  const cards = await getRows('Tarjetas');
  const found = cards.find((r) => r.codigo.toUpperCase() === cleanCode);
  if (!found) {
    throw new Error('Tarjeta no encontrada.');
  }

  const currentPoints = Number(found.puntos || 0);
  const nextPoints = currentPoints + delta;
  if (nextPoints < 0) {
    throw new Error('Puntos insuficientes para realizar el canje.');
  }

  await updateRow('Tarjetas', found._rowNumber, {
    ...found,
    puntos: nextPoints,
  });

  const now = new Date().toISOString();
  await appendRow('Movimientos', {
    id: crypto.randomUUID(),
    codigo_tarjeta: found.codigo,
    tipo: String(tipo).toUpperCase(),
    puntos: delta,
    descripcion: descripcion || (delta > 0 ? 'Suma de puntos en visita' : 'Canje de premio'),
    fecha: now,
  });

  return {
    codigo: found.codigo,
    puntos: nextPoints,
    delta,
  };
}
