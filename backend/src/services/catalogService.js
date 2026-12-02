import { getRows } from '../config/sheets.js';

function isActive(row) {
  const val = String(row.activo ?? 'true').trim().toLowerCase();
  return val !== 'false' && val !== '0' && val !== 'no';
}

/**
 * Lee los servicios y cortes activos desde Google Sheets.
 */
export async function getCatalogFromSheets() {
  const [serviciosRows, cortesRows] = await Promise.all([
    getRows('Servicios'),
    getRows('Cortes'),
  ]);

  const servicios = serviciosRows
    .filter(isActive)
    .map((s) => ({
      id: s.id,
      numero: s.numero,
      titulo: s.titulo,
      descripcion: s.descripcion,
      imagen_url: s.imagen_url,
    }));

  const cortes = cortesRows
    .filter(isActive)
    .map((c) => ({
      id: c.id,
      categoria: c.categoria,
      etiqueta: c.etiqueta,
      titulo: c.titulo,
      imagen_url: c.imagen_url,
    }));

  return { servicios, cortes };
}
