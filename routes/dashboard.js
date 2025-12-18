const router = require("express").Router();
const db = require("../config/db");
const { QueryTypes } = require("sequelize");
const verificarAuth = require("../middleware/verificarAuth");
const esAdmin = require("../middleware/esAdmin");

// GET /api/dashboard/resumen
router.get("/resumen", verificarAuth, esAdmin, async (req, res) => {
  try {
    // Ejecutamos todas las consultas al mismo tiempo (Paralelismo)
    const [
      ingresosData,
      pedidosData,
      clientesData,
      stockCriticoData,
      topProductosData,
      productosCriticosData,
    ] = await Promise.all([
      // 1. Ingresos Totales (Suma de todo lo no cancelado)
      db.query(
        "SELECT SUM(total) as total FROM Pedidos WHERE estado != 'cancelado'",
        { type: QueryTypes.SELECT }
      ),

      // 2. Pedidos Activos (Pendientes de entrega)
      db.query(
        "SELECT COUNT(*) as total FROM Pedidos WHERE estado IN ('pendiente', 'preparado', 'enviado')",
        { type: QueryTypes.SELECT }
      ),

      // 3. Total Clientes (Usuarios registrados)
      db.query("SELECT COUNT(*) as total FROM Usuarios WHERE rol = 'user'", {
        type: QueryTypes.SELECT,
      }),

      // 4. Stock Crítico (Productos con menos de 5 unidades)
      db.query("SELECT COUNT(*) as total FROM Productos WHERE stock < 10", {
        type: QueryTypes.SELECT,
      }),

      // 5. Top 5 Productos (Para la lista rápida)
      db.query(
        `
        SELECT TOP 5 p.id, p.nombre, p.imagenUrl, SUM(dp.cantidad) as vendidos 
        FROM DetallesPedido dp
        JOIN Productos p ON dp.productoId = p.id
        JOIN Pedidos ped ON dp.pedidoId = ped.id
        WHERE ped.estado != 'cancelado'
        GROUP BY p.id, p.nombre, p.imagenUrl
        ORDER BY vendidos DESC
      `,
        { type: QueryTypes.SELECT }
      ),

      // 6. Lista Detallada Stock Crítico (Para el modal de alerta)
      db.query(
        `
        SELECT TOP 10 id, nombre, sku, stock, imagenUrl 
        FROM Productos 
        WHERE stock < 10 
        ORDER BY stock ASC
      `,
        { type: QueryTypes.SELECT }
      ),
    ]);

    // --- [NUEVO - HISTORIA 2] CONSULTAS PARA GRÁFICOS ---

    // A. Ventas por Mes (Para el gráfico de líneas/barras)
    // Agrupa las ventas por Año-Mes (Ej: '2024-05')
    const ventasPorMes = await db.query(
      `
      SELECT FORMAT(createdAt, 'yyyy-MM') as mes, SUM(total) as total 
      FROM Pedidos 
      WHERE estado != 'cancelado' 
      GROUP BY FORMAT(createdAt, 'yyyy-MM') 
      ORDER BY mes ASC
    `,
      { type: QueryTypes.SELECT }
    );

    // B. Estado de los Pedidos (Para el gráfico de dona)
    const estadosPedidos = await db.query(
      `
      SELECT estado, COUNT(*) as cantidad 
      FROM Pedidos 
      GROUP BY estado
    `,
      { type: QueryTypes.SELECT }
    );

    // ----------------------------------------------------

    // Armamos el objeto de respuesta limpio
    res.json({
      kpis: {
        ingresos: ingresosData[0]?.total || 0,
        pedidosActivos: pedidosData[0]?.total || 0,
        clientes: clientesData[0]?.total || 0,
        stockCritico: stockCriticoData[0]?.total || 0,
      },
      topProductos: topProductosData,
      // --- [NUEVO - HISTORIA 2] ENVIAMOS LOS DATOS GRÁFICOS ---
      graficos: {
        ventasPorMes,
        estadosPedidos,
      },
      // Lista detallada de productos con stock crítico
      listas: {
        productosCriticos: productosCriticosData,
      },
    });
  } catch (error) {
    console.error("Error en Dashboard KPI:", error);
    res.status(500).json({ error: "Error al calcular estadísticas" });
  }
});

module.exports = router;
