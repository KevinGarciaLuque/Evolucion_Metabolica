import { Router } from "express";
import { verificarToken } from "../../../shared/middlewares/auth.js";
import { puedeEditarPagina, obtenerMiPagina, guardarMiPagina, subirImagen } from "../controllers/miPaginaWeb.controller.js";

// /api/mi-pagina-web  — editor de la página web del país (administrador del país y Super Admin)
const router = Router();
router.use(verificarToken, puedeEditarPagina);
router.get("/", obtenerMiPagina);
router.put("/", guardarMiPagina);
router.post("/imagen", subirImagen);

export default router;
