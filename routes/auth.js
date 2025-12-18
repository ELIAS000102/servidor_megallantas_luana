// routes/auth.js
const router = require('express').Router();
const Usuario = require('../models/Usuario');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');

// --- REGISTRO ---
router.post(
  '/registro',
  [
    body('email').isEmail().withMessage('Email inválido').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Mínimo 6 caracteres'),
    body('name').notEmpty().withMessage('Nombre obligatorio').escape()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { name, email, password } = req.body; 
      // El rol por defecto es 'user' (definido en el modelo), no hace falta enviarlo
      const nuevoUsuario = await Usuario.create({ name, email, password }); 
      res.status(201).json({ message: 'Usuario creado', userId: nuevoUsuario.id });
    } catch (error) { 
      console.error("Error en /registro:", error); 
      if (error.name === 'SequelizeUniqueConstraintError') {
        return res.status(409).json({ error: 'El email ya está registrado' });
      }
      res.status(500).json({ error: 'Error al registrar usuario' });
    } 
  }
);

// --- LOGIN ---
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Email inválido').normalizeEmail(),
    body('password').notEmpty().withMessage('Contraseña requerida')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { email, password } = req.body;
      const usuario = await Usuario.findOne({ where: { email } });

      if (!usuario) {
        return res.status(401).json({ error: 'Credenciales incorrectas' });
      }

      const esCorrecta = await usuario.compararPassword(password);
      if (!esCorrecta) {
        return res.status(401).json({ error: 'Credenciales incorrectas' });
      }

      // --- CAMBIO CLAVE: INCLUIMOS EL ROL EN EL PAYLOAD ---
      // Ahora el token lleva incrustado el permiso del usuario
      const payload = { 
        userId: usuario.id, 
        email: usuario.email, 
        name: usuario.name,
        rol: usuario.rol // <--- Nuevo campo
      }; 
      
      const token = jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: '1h'
      });

      res.cookie('token', token, {
        httpOnly: true,
        secure: true, 
        sameSite: 'none', 
        maxAge: 3600000,
        path: '/'  
      });

      res.json({ 
        message: 'Login exitoso', 
        usuario: {
          id: usuario.id, 
          email: usuario.email, 
          name: usuario.name,
          rol: usuario.rol, // <--- También lo enviamos al frontend
          avatarUrl: usuario.avatarUrl
        } 
      }); 

    } catch (error) {
      console.error("Error en /login:", error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }
);

// --- LOGOUT ---
router.post('/logout', (req, res) => {
  try {
    res.clearCookie('token', {
      httpOnly: true,
      secure: true,    
      sameSite: 'none', 
      path: '/'        
    });

    res.status(200).json({ message: 'Logout exitoso' });
  } catch (error) {
    console.error("Error en /logout:", error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

module.exports = router;