# Gent's Heaven Barber Shop

Proyecto separado en **3 capas** conectadas a **Google Sheets** como base de datos:

```text
gents-heaven3/
├── backend/    # Conexión a Google Sheets API v4, esquema y lógica de negocio
├── apis/       # Servidor REST (Express) que expone endpoints /api/*
└── frontend/   # Sitio web (HTML, CSS y JS) conectado 100% vía fetch() a /api/*
```

---

## 1. Configurar Google Sheets (Base de datos)

1. Crea un documento nuevo en [Google Sheets](https://sheets.google.com).
2. Copia el **Spreadsheet ID** de la URL:  
   `https://docs.google.com/spreadsheets/d/ESTE_ES_EL_ID/edit`
3. En [Google Cloud Console](https://console.cloud.google.com):
   - Habilita la **Google Sheets API**.
   - Crea una **Service Account** y descarga su clave JSON (`client_email` y `private_key`).
4. Abre tu Google Sheet, haz clic en **Compartir** y agrega el `client_email` de la Service Account con permiso de **Editor**.

> Al consultar `GET /api/health`, el backend creará automáticamente las pestañas (`Tarjetas`, `Movimientos`, `Servicios`, `Cortes`) y sus encabezados si aún no existen.

---

## 2. Configurar variables de entorno

Copia el archivo de ejemplo en `apis/.env` (o `backend/.env`):

```bash
cp apis/.env.example apis/.env
```

Completa los valores en `apis/.env`:

```env
PORT=3001
CORS_ORIGIN=http://localhost:5500

GOOGLE_SHEET_ID=tu_google_sheet_id_aqui
GOOGLE_SERVICE_ACCOUNT_EMAIL=tu-cuenta@tu-proyecto.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

ADMIN_API_KEY=cambia_esta_clave_secreta
```

---

## 3. Instalar dependencias y ejecutar en local

### Levantar la capa de APIs (`apis/` + `backend/`)
```bash
npm --prefix backend install
npm --prefix apis install
npm --prefix apis start
```
La API quedará escuchando en `http://localhost:3001`.

### Levantar el Frontend (`frontend/`)
En otra terminal, sirve la carpeta `frontend/` (por ejemplo con `npx serve` o Python):

```bash
npx serve frontend -l 5500
```
Abre `http://localhost:5500` en tu navegador.

---

## 4. Endpoints disponibles

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/health` | Verifica la API y crea/valida las pestañas en Google Sheets |
| `GET` | `/api/catalogo` | Devuelve `servicios` y `cortes` activos desde Google Sheets |
| `POST` | `/api/tarjetas` | Registra una tarjeta nueva o recupera una existente por WhatsApp |
| `GET` | `/api/tarjetas/:codigo` | Consulta una tarjeta y sus últimos movimientos |
| `POST` | `/api/tarjetas/:codigo/puntos` | Suma o canjea puntos (requiere header `x-admin-key`) |
