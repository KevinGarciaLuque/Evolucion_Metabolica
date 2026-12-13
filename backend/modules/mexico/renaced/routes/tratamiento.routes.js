import { Router } from "express";
import { verificarToken } from "../../../../shared/middlewares/auth.js";
import { resolverTenantDB } from "../middlewares/tenantDb.js";
import {
  getTratamientoByPaciente, createTratamiento, finalizarTratamiento,
  createTratamientoOtx, updateTratamientoOtx, deleteTratamientoOtx,
  createAjusteDosis, updateAjusteDosis, deleteAjusteDosis,
} from "../controllers/tratamiento.controller.js";

const router = Router({ mergeParams: true });
router.use(verificarToken, resolverTenantDB);
router.get("/",  getTratamientoByPaciente);
router.post("/", createTratamiento);
router.put("/finalizar", finalizarTratamiento);

// Otros tratamientos
router.post("/otros",            createTratamientoOtx);
router.put("/otros/:otxId",      updateTratamientoOtx);
router.delete("/otros/:otxId",   deleteTratamientoOtx);

// Ajustes de dosis de insulina
router.post("/ajustes",             createAjusteDosis);
router.put("/ajustes/:ajusteId",    updateAjusteDosis);
router.delete("/ajustes/:ajusteId", deleteAjusteDosis);

export default router;
