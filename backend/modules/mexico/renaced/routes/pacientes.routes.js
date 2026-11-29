import { Router } from "express";
import { verificarToken } from "../../../../shared/middlewares/auth.js";
import { resolverTenantDB } from "../middlewares/tenantDb.js";
import { resolverAlcanceClinica } from "../middlewares/scopeClinica.js";
import { verificarModulo } from "../middlewares/verificarModulo.js";
import {
  getPacientes,
  getPacienteById,
  createPaciente,
  updatePaciente,
  checkCurp,
  getUnidadesParaPaciente,
  getMedicosParaPaciente,
} from "../controllers/pacientes.controller.js";

const router = Router();

router.use(verificarToken, resolverTenantDB, resolverAlcanceClinica, verificarModulo("pacientes"));

router.get("/",                 getPacientes);
router.get("/check-curp/:curp", checkCurp);
router.get("/unidades",         getUnidadesParaPaciente);
router.get("/medicos",          getMedicosParaPaciente);
router.get("/:id",              getPacienteById);
router.post("/",      createPaciente);
router.put("/:id",    updatePaciente);

export default router;
