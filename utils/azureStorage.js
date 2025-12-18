// utils/azureStorage.js
const { BlobServiceClient } = require('@azure/storage-blob');
const path = require('path');
require('dotenv').config();

const AZURE_STORAGE_CONNECTION_STRING = process.env.AZURE_STORAGE_CONNECTION_STRING;

if (!AZURE_STORAGE_CONNECTION_STRING) {
  throw new Error("Error: Falta AZURE_STORAGE_CONNECTION_STRING en el archivo .env");
}

const blobServiceClient = BlobServiceClient.fromConnectionString(AZURE_STORAGE_CONNECTION_STRING);

/**
 * Sube un archivo a Azure Blob Storage a un contenedor específico.
 * @param {Object} file - Objeto file de Multer
 * @param {string} containerName - Nombre del contenedor ('perfiles' o 'productos')
 */
async function uploadImageToAzure(file, containerName) {
  try {
    // 1. Validamos que nos hayan dicho a dónde enviarlo
    if (!containerName) {
        throw new Error("Debes especificar el nombre del contenedor (ej: 'perfiles' o 'productos')");
    }

    // 2. Obtenemos referencia al contenedor DINÁMICO
    const containerClient = blobServiceClient.getContainerClient(containerName);

    // Opcional: Crear el contenedor si no existe (útil la primera vez)
    await containerClient.createIfNotExists({ access: 'blob' });

    // 3. Crear nombre único
    const fileExtension = path.extname(file.originalname);
    const blobName = `${Date.now()}-${Math.round(Math.random() * 1000)}${fileExtension}`;
    
    // 4. Subir
    const blockBlobClient = containerClient.getBlockBlobClient(blobName);
    await blockBlobClient.uploadData(file.buffer, {
      blobHTTPHeaders: { blobContentType: file.mimetype }
    });

    return blockBlobClient.url;

  } catch (error) {
    console.error(`Error subiendo a container [${containerName}]:`, error.message);
    throw new Error("Error al subir la imagen a la nube");
  }
}

module.exports = { uploadImageToAzure };