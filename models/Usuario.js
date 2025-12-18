// models/Usuario.js
const { DataTypes } = require('sequelize');
const db = require('../config/db');
const bcrypt = require('bcryptjs');

const Usuario = db.define('Usuario', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: true 
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: { isEmail: true }
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false
  },
  avatarUrl: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: null
  },
  // --- NUEVOS CAMPOS ---
  telefono: {
    type: DataTypes.STRING,
    allowNull: true
  },
  direccion: {
    type: DataTypes.STRING, // Puede ser largo, STRING en Sequelize mapea a NVARCHAR(255) por defecto, pero funciona para textos normales.
    allowNull: true
  },
  dni: {
    type: DataTypes.STRING,
    allowNull: true
  },
  rol: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'user' // Por seguridad, siempre es 'user' a menos que se cambie manual
  }
}, {
  hooks: {
    beforeCreate: async (usuario) => {
      if (usuario.password) {
        const salt = await bcrypt.genSalt(10);
        usuario.password = await bcrypt.hash(usuario.password, salt);
      }
    }
  },
  timestamps: true
});

Usuario.prototype.compararPassword = function(password) {
  return bcrypt.compare(password, this.password); 
};

module.exports = Usuario;