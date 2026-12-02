/**
 * Esquema de pestañas y columnas en Google Sheets.
 * Cada propiedad representa una hoja (tab) dentro del Spreadsheet.
 */
export const SHEETS_SCHEMA = {
  Tarjetas: [
    'codigo',
    'nombre',
    'telefono',
    'cumpleanos',
    'puntos',
    'referido_por',
    'creado_en',
  ],
  Movimientos: [
    'id',
    'codigo_tarjeta',
    'tipo',
    'puntos',
    'descripcion',
    'fecha',
  ],
  Servicios: [
    'id',
    'numero',
    'titulo',
    'descripcion',
    'imagen_url',
    'activo',
  ],
  Cortes: [
    'id',
    'categoria',
    'etiqueta',
    'titulo',
    'imagen_url',
    'activo',
  ],
};
