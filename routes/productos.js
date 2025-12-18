const router = require("express").Router();
const Producto = require("../models/Producto");
const verificarAuth = require("../middleware/verificarAuth");
// 1. IMPORTAMOS EL NUEVO MIDDLEWARE
const esAdmin = require("../middleware/esAdmin");
const { uploadImageToAzure } = require("../utils/azureStorage");

const multer = require("multer");
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

// --- RUTAS PÚBLICAS (Cualquier usuario registrado puede ver) ---

router.get("/", async (req, res) => {
  try {
    const productos = await Producto.findAll({
      order: [["createdAt", "DESC"]],
    });
    res.json(productos);
  } catch (error) {
    res.status(500).json({ error: "Error al obtener productos" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const producto = await Producto.findByPk(req.params.id);
    if (!producto)
      return res.status(404).json({ error: "Producto no encontrado" });
    res.json(producto);
  } catch (error) {
    res.status(500).json({ error: "Error al obtener el producto" });
  }
});

// --- RUTAS PROTEGIDAS (SOLO ADMIN) ---
// Observa cómo encadenamos los middlewares: verificarAuth -> esAdmin -> upload -> controlador

// 1. CREAR
router.post(
  "/",
  verificarAuth,
  esAdmin,
  upload.single("imagen"),
  async (req, res) => {
    try {
      let imagenUrl = null;
      if (req.file) {
        // Enviamos al contenedor 'productos'
        imagenUrl = await uploadImageToAzure(req.file, "productos");
      }

      const nuevoProducto = await Producto.create({
        ...req.body,
        imagenUrl: imagenUrl,
      });

      res
        .status(201)
        .json({ message: "Producto creado", producto: nuevoProducto });
    } catch (error) {
      console.error("Error:", error);
      if (error.name === "SequelizeUniqueConstraintError") {
        return res.status(400).json({ error: "El SKU ya existe" });
      }
      res.status(500).json({ error: "Error al crear el producto" });
    }
  }
);

// 2. ACTUALIZAR
router.put(
  "/:id",
  verificarAuth,
  esAdmin,
  upload.single("imagen"),
  async (req, res) => {
    try {
      const producto = await Producto.findByPk(req.params.id);
      if (!producto)
        return res.status(404).json({ error: "Producto no encontrado" });

      if (req.file) {
        const nuevaUrl = await uploadImageToAzure(req.file, "productos");
        producto.imagenUrl = nuevaUrl;
      }

      Object.assign(producto, req.body);
      await producto.save();
      res.json({ message: "Producto actualizado", producto });
    } catch (error) {
      res.status(500).json({ error: "Error al actualizar producto" });
    }
  }
);

// 3. ELIMINAR
router.delete("/:id", verificarAuth, esAdmin, async (req, res) => {
  try {
    const producto = await Producto.findByPk(req.params.id);
    if (!producto)
      return res.status(404).json({ error: "Producto no encontrado" });

    await producto.destroy();
    res.json({ message: "Producto eliminado" });
  } catch (error) {
    res.status(500).json({ error: "Error al eliminar producto" });
  }
});

module.exports = router;
