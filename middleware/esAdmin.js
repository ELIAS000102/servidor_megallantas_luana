// middleware/esAdmin.js
/**
 * Middleware para validar si el usuario tiene rol de 'admin'.
 * DEBE usarse después de 'verificarAuth', ya que necesita 'req.usuario'.
 */
module.exports = (req, res, next) => {
  // 1. Verificamos si existe el usuario (inyectado por verificarAuth)
  if (!req.usuario) {
    return res.status(401).json({ error: 'Usuario no autenticado' });
  }

  // 2. Verificamos el rol
  if (req.usuario.rol === 'admin') {
    // Si es admin, dejamos pasar la petición
    next();
  } else {
    // Si es cliente (user), le prohibimos el paso
    // 403 Forbidden = Sabes quién soy, pero no tengo permiso
    res.status(403).json({ error: 'Acceso denegado: Requiere permisos de administrador' });
  }
};