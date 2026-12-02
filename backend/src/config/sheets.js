import { google } from 'googleapis';
import { SHEETS_SCHEMA } from '../schema.js';

let cachedClient = null;

function getRequiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}`);
  }
  return value;
}

/**
 * Crea o reutiliza el cliente autenticado de Google Sheets API v4.
 */
export function getSheetsClient() {
  if (cachedClient) return cachedClient;

  const email = getRequiredEnv('GOOGLE_SERVICE_ACCOUNT_EMAIL');
  const rawKey = getRequiredEnv('GOOGLE_PRIVATE_KEY');
  const key = rawKey.replace(/\\n/g, '\n');

  const auth = new google.auth.JWT({
    email,
    key,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  cachedClient = google.sheets({ version: 'v4', auth });
  return cachedClient;
}

export function getSpreadsheetId() {
  return getRequiredEnv('GOOGLE_SHEET_ID');
}

/**
 * Convierte una fila (array) a objeto según las columnas del esquema.
 */
function rowToObject(headers, row, rowIndex) {
  const obj = { _rowNumber: rowIndex + 2 };
  headers.forEach((col, i) => {
    obj[col] = row[i] ?? '';
  });
  return obj;
}

/**
 * Convierte un objeto a fila ordenada según las columnas del esquema.
 */
function objectToRow(headers, data) {
  return headers.map((col) => (data[col] ?? '').toString());
}

/**
 * Lee todas las filas de datos de una pestaña (omite la fila 1 de encabezados).
 */
export async function getRows(sheetName) {
  const headers = SHEETS_SCHEMA[sheetName];
  if (!headers) throw new Error(`Hoja no definida en esquema: ${sheetName}`);

  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${sheetName}!A2:Z`,
  });

  const rows = res.data.values || [];
  return rows.map((row, idx) => rowToObject(headers, row, idx));
}

/**
 * Agrega una nueva fila al final de la pestaña.
 */
export async function appendRow(sheetName, data) {
  const headers = SHEETS_SCHEMA[sheetName];
  if (!headers) throw new Error(`Hoja no definida en esquema: ${sheetName}`);

  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${sheetName}!A:Z`,
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [objectToRow(headers, data)],
    },
  });
}

/**
 * Actualiza una fila existente por su número de fila en Google Sheets (base 1).
 */
export async function updateRow(sheetName, rowNumber, data) {
  const headers = SHEETS_SCHEMA[sheetName];
  if (!headers) throw new Error(`Hoja no definida en esquema: ${sheetName}`);

  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${sheetName}!A${rowNumber}`,
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [objectToRow(headers, data)],
    },
  });
}

/**
 * Verifica conectividad con el Spreadsheet y crea pestañas/encabezados faltantes.
 */
export async function ensureSchema() {
  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();

  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const existingTitles = new Set(
    (meta.data.sheets || []).map((s) => s.properties?.title)
  );

  const missingTabs = Object.keys(SHEETS_SCHEMA).filter(
    (title) => !existingTitles.has(title)
  );

  if (missingTabs.length > 0) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: missingTabs.map((title) => ({
          addSheet: { properties: { title } },
        })),
      },
    });
  }

  for (const [sheetName, headers] of Object.entries(SHEETS_SCHEMA)) {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetName}!A1:Z1`,
    });
    const firstRow = res.data.values?.[0] || [];
    if (firstRow.length === 0) {
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${sheetName}!A1`,
        valueInputOption: 'RAW',
        requestBody: { values: [headers] },
      });
    }
  }

  return {
    spreadsheetTitle: meta.data.properties?.title || '',
    sheets: Object.keys(SHEETS_SCHEMA),
  };
}
