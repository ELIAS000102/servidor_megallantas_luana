// models/DetallePedido.js
const { DataTypes } = require('sequelize');
const db = require('../config/db');


const DetallePedido = db.define('DetallePedido', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  // pedidoId y productoId se gestionan con las relaciones, pero las definimos para claridad
  pedidoId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  productoId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  cantidad: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  // Importante: Precio al momento de la compra
  precioUnitario: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  }
}, {
  timestamps: true,
  tableName: 'DetallesPedido' 
});

module.exports = DetallePedido;



