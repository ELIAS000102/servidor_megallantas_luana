// config/db.js
const { Sequelize } = require('sequelize');
require('dotenv').config();

const db = new Sequelize(
  process.env.DB_NAME,     // Nombre de la base de datos
  process.env.DB_USER,     // Usuario de Azure SQL
  process.env.DB_PASS,     // Contraseña
  {
    host: process.env.DB_HOST, // URL del servidor de Azure
    dialect: 'mssql',          // ¡Importante: dialecto para SQL Server!
    
    // Opciones específicas para Azure SQL y tedious
    dialectOptions: {
      options: {
        encrypt: true, // Requerido por Azure para conexiones seguras
      }
    },
    
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    },

    logging: false // Desactiva los logs de SQL en la consola (opcional)
  }
);

module.exports = db;