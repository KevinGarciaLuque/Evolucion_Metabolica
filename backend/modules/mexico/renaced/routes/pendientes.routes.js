import { Router } from "express";
import { verificarToken } from "../../../../shared/middlewares/auth.js";
import { resolverTenantDB } from "../middlewares/tenantDb.js";
import { resolverAlcanceClinica } from "../middlewares/scopeClinica.js";
import { verificarModulo } from "../middlewares/verificarModulo.js";
import { getPendientes, excelPendientes } from "../controllers/indicadores.controller.js";

// Lista de trabajo del médico: va con el permiso de Pacientes (no requiere el de Reportes)
const router = Router();
router.use(verificarToken, resolverTenantDB, resolverAlcanceClinica, verificarModulo("pacientes"));
router.get("/", getPendientes);
router.get("/excel", excelPendientes);
export default router;
