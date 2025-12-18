//src/index.js
require('dotenv').config(); 
const express = require('express');
const cors = require('cors'); 
const cookieParser = require('cookie-parser');
const db = require('./config/db');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

// --- IMPORTAMOS TODOS LOS MODELOS ---
const Usuario = require('./models/Usuario');
const Producto = require('./models/Producto');
const Pedido = require('./models/Pedido');
const DetallePedido = require('./models/DetallePedido');


const app = express();

// --- 1. SEGURIDAD DE CABECERAS (Siempre primero) ---
app.use(helmet());

// --- 2. CORS (CRÍTICO: MOVER AQUÍ) ---
// Definimos explícitamente los orígenes permitidos usando dos variables
const allowedOrigins = [
  process.env.FRONTEND_URL_1, 
  process.env.FRONTEND_URL_2  
].filter(Boolean); // Filtramos valores undefined o vacíos por seguridad

app.use(cors({
  origin: function (origin, callback) {
    // Permitir peticiones sin origen (como Postman o Apps móviles)
    if (!origin) return callback(null, true);
    
    // Verificar si el origen está en nuestra lista blanca
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Bloqueado por política CORS: Origen no permitido'));
    }
  },
  credentials: true 
}));

// --- 3. PARSEADORES ---
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

// --- 4. LIMITADOR GENERAL (Anti-DoS) ---
const limiterGeneral = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 100, 
  message: 'Demasiadas peticiones desde esta IP, por favor intente más tarde.',
  standardHeaders: true, 
  legacyHeaders: false,
});
app.use(limiterGeneral);

// --- 5. LIMITADOR LOGIN (Anti-Fuerza Bruta) ---
const limiterAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15, 
  message: 'Cuenta bloqueada temporalmente por demasiados intentos fallidos.',
  standardHeaders: true,
  legacyHeaders: false,
});


// --- DEFINICIÓN DE RELACIONES (ASOCIACIONES) ---
// Esto le dice a Sequelize cómo unir las tablas en las consultas

// 1. Usuario <-> Pedidos
Usuario.hasMany(Pedido, { foreignKey: 'usuarioId' });
Pedido.belongsTo(Usuario, { foreignKey: 'usuarioId' });

// 2. Pedido <-> Detalles
Pedido.hasMany(DetallePedido, { foreignKey: 'pedidoId' });
DetallePedido.belongsTo(Pedido, { foreignKey: 'pedidoId' });

// 3. Producto <-> Detalles
Producto.hasMany(DetallePedido, { foreignKey: 'productoId' });
DetallePedido.belongsTo(Producto, { foreignKey: 'productoId' });


// --- RUTAS ---
app.use('/api/auth', limiterAuth, require('./routes/auth'));
app.use('/api/usuarios', require('./routes/usuarios'));
app.use('/api/pedidos', require('./routes/pedidos')); 
app.use('/api/productos', require('./routes/productos')); 
app.use('/api/dashboard', require('./routes/dashboard')); 

// --- DB y SERVIDOR ---
// Usamos { alter: true } temporalmente para que cree la tabla de Productos
db.sync() 
  .then(() => console.log('Base de datos conectada y relaciones establecidas'))
  .catch(err => console.error('Error BD:', err));

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
  console.log(`Servidor seguro escuchando en puerto ${PORT}`);
});