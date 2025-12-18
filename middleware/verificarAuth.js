// middleware/verificarAuth.js

const jwt = require('jsonwebtoken');

/**
 * Middleware para verificar la autenticación del usuario.
 * Lee el token JWT desde la cookie 'token'.
 * Si el token es válido, añade el payload del token (datos del usuario) a 'req.usuario'.
 * Si el token es inválido, expiró o no existe, responde con un error 401.
 */
function verificarAuth(req, res, next) {
  // 1. Obtenemos el token de la cookie HttpOnly
  const token = req.cookies.token;

  // 2. Si no hay cookie de token, el usuario no está autenticado
  if (!token) {
    return res.status(401).json({ error: 'Acceso denegado: No hay token' });
  }

  try {
    // 3. Verificamos el token
    // jwt.verify() comprueba la firma Y la fecha de expiración
    const payloadVerificado = jwt.verify(token, process.env.JWT_SECRET);
    
    // 4. Si el token es válido, adjuntamos el payload a la request (req)
    // Ahora todas las siguientes rutas/middlewares tendrán acceso a req.usuario
    // (que contiene userId, email, y rol)
    req.usuario = payloadVerificado; 
    
    // 5. Pasamos al siguiente middleware o a la ruta final
    next(); 

  } catch (error) {
    // Si el token expiró (TokenExpiredError) o la firma es inválida,
    // jwt.verify() lanzará un error que atrapamos aquí.
    res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

module.exports = verificarAuth;