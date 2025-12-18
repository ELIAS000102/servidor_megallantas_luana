// routes/pedidos.js
const router = require('express').Router();
const db = require('../config/db'); // Necesario para transacciones
const Pedido = require('../models/Pedido');
const DetallePedido = require('../models/DetallePedido');
const Usuario = require('../models/Usuario');
const Producto = require('../models/Producto');
const verificarAuth = require('../middleware/verificarAuth');
const esAdmin = require('../middleware/esAdmin');

// ==========================================
// RUTA DE CLIENTE (COMPRAR)
// ==========================================

// CREAR NUEVO PEDIDO (Cualquier usuario logueado)
router.post('/', verificarAuth, async (req, res) => {
  // Iniciamos una transacción: "Todo o Nada"
  const t = await db.transaction();

  try {
    // 1. Recibir datos del carrito
    // items: [{ productoId: 1, cantidad: 2 }, ...]
    const { items, direccionEnvio, metodoPago } = req.body;
    const usuarioId = req.usuario.userId; // Del token

    if (!items || items.length === 0) {
      await t.rollback();
      return res.status(400).json({ error: 'El carrito está vacío' });
    }

    let totalCalculado = 0;
    const detallesParaCrear = [];

    // 2. Procesar cada producto del carrito
    for (const item of items) {
      // Buscamos el producto en la BD (dentro de la transacción)
      const producto = await Producto.findByPk(item.productoId, { transaction: t });
      
      if (!producto) {
        throw new Error(`El producto con ID ${item.productoId} no existe`);
      }

      // Verificamos Stock
      if (producto.stock < item.cantidad) {
        throw new Error(`Stock insuficiente para ${producto.nombre}. Disponible: ${producto.stock}`);
      }

      // Restamos el stock (Inventario)
      producto.stock -= item.cantidad;
      await producto.save({ transaction: t });

      // Calculamos precio real (Seguridad: Usamos el precio de la BD, no del front)
      const subtotal = Number(producto.precio) * item.cantidad;
      totalCalculado += subtotal;

      // Preparamos el detalle
      detallesParaCrear.push({
        productoId: producto.id,
        cantidad: item.cantidad,
        precioUnitario: producto.precio // Guardamos precio histórico
      });
    }

    // 3. Crear la Cabecera del Pedido
    const nuevoPedido = await Pedido.create({
      usuarioId,
      total: totalCalculado,
      estado: 'pendiente', 
      metodoPago: metodoPago || 'tarjeta',
      direccionEnvio: direccionEnvio || 'Dirección principal del usuario', 
    }, { transaction: t });

    // 4. Crear los Detalles (Renglones)
    for (const detalle of detallesParaCrear) {
      await DetallePedido.create({
        pedidoId: nuevoPedido.id,
        ...detalle
      }, { transaction: t });
    }

    // 5. Confirmar Transacción (Éxito total)
    await t.commit();

    res.status(201).json({ 
      message: 'Pedido realizado con éxito', 
      pedidoId: nuevoPedido.id,
      total: totalCalculado 
    });

  } catch (error) {
    // Si algo falla, revertimos todos los cambios (incluido el stock restado)
    await t.rollback();
    console.error("Error al crear pedido:", error);
    // Enviamos el mensaje de error específico (ej: "Stock insuficiente")
    res.status(400).json({ error: error.message || 'Error al procesar la compra' });
  }
});

// OBTENER MIS PEDIDOS HU Consulta del Estado de Mi Pedido en Tiempo Real
router.get('/mis-pedidos', verificarAuth, async (req, res) => {
  try {
    const pedidos = await Pedido.findAll({
      where: { usuarioId: req.usuario.userId }, // Solo los del usuario logueado
      order: [['createdAt', 'DESC']], // Los más recientes primero
      include: [
        {
          model: DetallePedido,
          include: [
            {
              model: Producto,
              attributes: ['id', 'nombre', 'imagenUrl'] // Datos visuales del producto
            }
          ]
        }
      ]
    });
    res.json(pedidos);
  } catch (error) {
    console.error("Error al obtener mis pedidos:", error);
    res.status(500).json({ error: 'Error al cargar el historial' });
  }
});

// ==========================================
// RUTAS DE ADMINISTRADOR (GESTIÓN)
// ==========================================

// LISTAR TODOS LOS PEDIDOS
router.get('/', verificarAuth, esAdmin, async (req, res) => {
  try {
    const pedidos = await Pedido.findAll({
      order: [['createdAt', 'DESC']], 
      include: [
        {
          model: Usuario, 
          attributes: ['id', 'name', 'email'] 
        },
        {
          model: DetallePedido, 
          include: [
            {
              model: Producto, 
              attributes: ['id', 'nombre', 'imagenUrl', 'sku'] // Agregamos SKU por si acaso
            }
          ]
        }
      ]
    });
    res.json(pedidos);
  } catch (error) {
    console.error("Error al obtener pedidos:", error);
    res.status(500).json({ error: 'Error al cargar el historial de pedidos' });
  }
});

// CAMBIAR ESTADO DE PEDIDO
router.put('/:id/estado', verificarAuth, esAdmin, async (req, res) => {
  try {
    const { estado } = req.body; 
    const pedido = await Pedido.findByPk(req.params.id);

    if (!pedido) {
      return res.status(404).json({ error: 'Pedido no encontrado' });
    }

    pedido.estado = estado;
    await pedido.save();

    res.json({ message: 'Estado actualizado', pedido });

  } catch (error) {
    console.error("Error al actualizar estado:", error);
    res.status(500).json({ error: 'Error al actualizar el pedido' });
  }
});

module.exports = router;