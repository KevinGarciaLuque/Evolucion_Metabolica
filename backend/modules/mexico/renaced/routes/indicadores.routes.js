import { Router } from "express";
import { verificarToken } from "../../../../shared/middlewares/auth.js";
import { resolverTenantDB } from "../middlewares/tenantDb.js";
import { resolverAlcanceClinica } from "../middlewares/scopeClinica.js";
import { verificarModulo } from "../middlewares/verificarModulo.js";
import { getIndicadores, getPacientesIndicador, excelIndicador } from "../controllers/indicadores.controller.js";

// Los indicadores usan el mismo permiso de módulo que Reportes
const router = Router();
router.use(verificarToken, resolverTenantDB, resolverAlcanceClinica, verificarModulo("reportes"));
router.get("/", getIndicadores);
router.get("/pacientes", getPacientesIndicador);
router.get("/excel", excelIndicador);
export default router;
