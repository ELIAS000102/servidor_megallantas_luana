// models/Pedido.js
const { DataTypes } = require('sequelize');
const db = require('../config/db');

const Pedido = db.define('Pedido', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  // La clave foránea usuarioId se define automáticamente en las relaciones, 
  // pero es buena práctica declararla si quieres control estricto.
  usuarioId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  total: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  estado: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'pendiente' // pendiente, pagado, enviado, entregado, cancelado
  },
  metodoPago: {
    type: DataTypes.STRING,
    allowNull: true
  },
  direccionEnvio: {
    type: DataTypes.TEXT, // Usamos TEXT para direcciones largas
    allowNull: false
  }
}, {
  timestamps: true
});

module.exports = Pedido;