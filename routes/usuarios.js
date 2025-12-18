
//src/routes/usuarios.js
const router = require('express').Router();
const verificarAuth = require('../middleware/verificarAuth');
// 1. IMPORTAMOS EL GUARDIA ADMIN
const esAdmin = require('../middleware/esAdmin');
const Usuario = require('../models/Usuario');
const { uploadImageToAzure } = require('../utils/azureStorage');

const multer = require('multer');
const upload = multer({ 
  storage: multer.memoryStorage(),  
  limits: { fileSize: 5 * 1024 * 1024 } 
});


router.get('/perfil', verificarAuth, async (req, res) => {
    try {
        const usuario = await Usuario.findByPk(req.usuario.userId, {
          attributes: ['id', 'email', 'name', 'avatarUrl', 'createdAt', 'telefono', 'direccion', 'dni', 'rol']
        });
        if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });
        res.json(usuario);
    } catch (error) {
        res.status(500).json({ error: 'Error de servidor' });
    }
});

router.put('/perfil', verificarAuth, async (req, res) => {
    // ... código existente ...
    try {
        const { name, telefono, direccion, dni } = req.body;
        const usuario = await Usuario.findByPk(req.usuario.userId);
        if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });
    
        if (name !== undefined) usuario.name = name;
        if (telefono !== undefined) usuario.telefono = telefono;
        if (direccion !== undefined) usuario.direccion = direccion;
        if (dni !== undefined) usuario.dni = dni;
    
        await usuario.save();
        res.json({ message: 'Perfil actualizado', usuario });
    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar' });
    }
});

router.post('/foto-perfil', verificarAuth, upload.single('imagen'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No imagen' });
        const urlPublica = await uploadImageToAzure(req.file, 'perfiles');
        const usuario = await Usuario.findByPk(req.usuario.userId);
        usuario.avatarUrl = urlPublica;
        await usuario.save();
        res.json({ message: 'Foto actualizada', avatarUrl: urlPublica });
    } catch (error) {
        res.status(500).json({ error: 'Error' });
    }
});


// --- RUTA PROTEGIDA: LISTA DE CLIENTES ---
// Ahora agregamos 'esAdmin' aquí.
router.get('/todos', verificarAuth, esAdmin, async (req, res) => {
  try {
    const usuarios = await Usuario.findAll({
      // Solo el admin puede ver esta lista completa
      attributes: ['id', 'name', 'email', 'avatarUrl', 'rol', 'telefono', 'dni', 'direccion'] 
    });
    res.json(usuarios);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener clientes' });
  }
});


module.exports = router;