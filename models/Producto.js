// models/Producto.js
const { DataTypes } = require('sequelize');
const db = require('../config/db');

const Producto = db.define('Producto', {
  // --- IDENTIFICACIÓN ---
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  nombre: {
    type: DataTypes.STRING,
    allowNull: false
  },
  marca: {
    type: DataTypes.STRING,
    allowNull: false
  },
  modelo: {
    type: DataTypes.STRING,
    allowNull: false
  },
  sku: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },

  // --- ESPECIFICACIONES TÉCNICAS ---
  ancho: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  perfil: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  aro: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  indiceCarga: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  indiceVelocidad: {
    type: DataTypes.STRING,
    allowNull: true
  },
  tipoVehiculo: {
    type: DataTypes.STRING,
    allowNull: true
  },

  // --- DATOS COMERCIALES ---
  precio: {
    type: DataTypes.DECIMAL(10, 2), // 10 dígitos, 2 decimales
    allowNull: false
  },
  precioOferta: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true
  },
  stock: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },

  // --- VISUAL Y DESCRIPTIVO ---
  // Usamos TEXT para que coincida con NVARCHAR(MAX) en SQL Server
  imagenUrl: {
    type: DataTypes.TEXT, 
    allowNull: true
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  timestamps: true // Crea automáticamente createdAt y updatedAt
});

module.exports = Producto;