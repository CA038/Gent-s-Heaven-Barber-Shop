/**
 * Verifica la clave administrativa en el header x-admin-key.
 */
export function requireAdminKey(req, res, next) {
  const configured = process.env.ADMIN_API_KEY;
  if (!configured) {
    return res.status(500).json({ error: 'ADMIN_API_KEY no configurada en el servidor.' });
  }

  const provided = req.get('x-admin-key');
  if (!provided || provided !== configured) {
    return res.status(401).json({ error: 'No autorizado.' });
  }

  return next();
}
