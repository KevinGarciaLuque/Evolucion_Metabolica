import { Router } from "express";
import { verificarToken } from "../../../../shared/middlewares/auth.js";
import { resolverTenantDB } from "../middlewares/tenantDb.js";
import {
  getConsultasByPaciente,
  createConsulta,
  createHojaConsulta,
  getHistorialConsultas,
  getMedicoActual,
  getMedicosConsulta,
  getConsultaParaEditar,
  updateHojaConsulta,
} from "../controllers/consultas.controller.js";
import { getBorrador, guardarBorrador, borrarBorrador } from "../controllers/borradores.controller.js";

const router = Router({ mergeParams: true });

router.use(verificarToken, resolverTenantDB);

router.get("/",   getConsultasByPaciente);
router.get("/medico-actual", getMedicoActual); // médico vinculado al usuario en sesión
router.get("/medicos", getMedicosConsulta); // para elegir el médico de la consulta
router.get("/historial", getHistorialConsultas); // visitas agrupadas por fecha (incluye datos del sistema anterior)
router.post("/",  createConsulta);
router.post("/hoja", createHojaConsulta); // consulta completa: visita + secciones con datos
router.get("/borrador", getBorrador);       // consulta a medio capturar del usuario
router.put("/borrador", guardarBorrador);
router.delete("/borrador", borrarBorrador);
router.get("/:consulta_id(\\d+)/edicion", getConsultaParaEditar);
router.put("/:consulta_id(\\d+)/hoja", updateHojaConsulta);

export default router;
