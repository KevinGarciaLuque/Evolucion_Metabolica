import { verificarToken } from "../../../../shared/middlewares/auth.js";
// Calcula el alcance de datos del usuario RENACED autenticado (equivale a los niveles del sistema anterior):
//   perfil 1 (Administrador de país) y Super Admin (impersonación) → todas las clínicas, con identidad (≈ Root).
//   perfil 7 (Consulta nacional)  → todas las clínicas, SOLO LECTURA y SIN identidad del paciente (≈ NACIONAL).
//   perfil 8 (Consulta estatal)   → solo las clínicas de su estado, SOLO LECTURA y SIN identidad (≈ ESTATAL).
//   resto (Médico, Asistente, Enfermera, Admin de Clínica…) → solo su propia unidad (≈ UNIDAD MÉDICA).
//
// req.alcance:
//   esAdmin   → ve todas las clínicas.
//   unidadId  → un id (perfiles de clínica), un arreglo de ids (estatal) o null (admin).
//               Las consultas deben usar `IN (?)`, que acepta ambos.
//   anonimo   → no se debe mostrar nombre, CURP, contacto, domicilio ni documentos del paciente.
export const PERFIL_CONSULTA_NACIONAL = 7;
export const PERFIL_CONSULTA_ESTATAL = 8;
export const PERFILES_SOLO_LECTURA = [PERFIL_CONSULTA_NACIONAL, PERFIL_CONSULTA_ESTATAL];

/** ¿Este alcance permite ver pacientes de la unidad indicada? */
export function unidadPermitida(alcance, unidadId) {
  if (alcance.esAdmin) return true;
  if (Array.isArray(alcance.unidadId)) return alcance.unidadId.map(Number).includes(Number(unidadId));
  return alcance.unidadId === unidadId;
}

/** Alcance de un usuario. `db` es la base del país (para resolver las clínicas del estado de un perfil estatal). */
export async function calcularAlcance(db, usuario) {
  const perfil = usuario?.perfil_id;
  const superAdmin = !!usuario?.super_admin;
  const soloLectura = PERFILES_SOLO_LECTURA.includes(perfil) && !superAdmin;
  const anonimo = soloLectura;

  if (superAdmin || perfil === 1 || perfil === PERFIL_CONSULTA_NACIONAL) {
    return { esAdmin: true, unidadId: null, anonimo, soloLectura, perfil };
  }

  if (perfil === PERFIL_CONSULTA_ESTATAL) {
    const [[u]] = await db.query("SELECT estado_cve FROM usuario WHERE id = ?", [usuario.id]);
    if (!u?.estado_cve) return { sinAcceso: "Tu usuario estatal no tiene un estado asignado. Contacta al administrador.", perfil };
    const [rows] = await db.query(
      `SELECT us.id FROM unidad_servicio_salud us
         JOIN establecimiento_salud e ON e.clave = us.establecimiento_cve
        WHERE e.estado_cve = ?`, [u.estado_cve]);
    // [0] evita un IN () vacío (que no es SQL válido) cuando el estado aún no tiene clínicas.
    return { esAdmin: false, unidadId: rows.length ? rows.map((r) => r.id) : [0], estado_cve: u.estado_cve, anonimo, soloLectura, perfil };
  }

  const unidadId = usuario?.unidad_servicio_id ?? null;
  if (!unidadId) return { sinAcceso: "Tu usuario no tiene una clínica asignada. Contacta al administrador.", perfil };
  return { esAdmin: false, unidadId, anonimo: false, soloLectura: false, perfil };
}

export async function resolverAlcanceClinica(req, res, next) {
  try {
    const alcance = await calcularAlcance(req.db, req.usuario);
    if (alcance.sinAcceso) return res.status(403).json({ error: alcance.sinAcceso });
    req.alcance = alcance;
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "No se pudo determinar el alcance del usuario" });
  }
}

/** Corta el paso a quien no debe ver datos que identifican al paciente (documentos firmados, PDFs, etc.). */
export function sinIdentidad(req, res, next) {
  if (req.alcance?.anonimo) return res.status(403).json({ error: "Tu perfil no puede ver documentos que identifican al paciente" });
  next();
}

// Guarda global (se monta antes de todas las rutas de RENACED México): los perfiles de consulta
// (nacional y estatal) solo pueden leer. Se permiten las exportaciones de /reportes
// (el Excel se inicia con POST pero solo lee) y el login.
export function soloLecturaConsultaNacional(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (req.path.startsWith("/auth") || req.path.startsWith("/reportes")) return next();
  verificarToken(req, res, () => {
    if (PERFILES_SOLO_LECTURA.includes(req.usuario?.perfil_id) && !req.usuario?.super_admin) {
      return res.status(403).json({ error: "Los perfiles de consulta (nacional y estatal) son de solo lectura" });
    }
    next();
  });
}

// Guarda todos los sub-recursos anidados de un paciente (consultas, laboratorio,
// tratamiento, evaluación, etc. — /api/renaced/pacientes/:paciente_id/*). Sin esto,
// un usuario podría leer o modificar datos clínicos de un paciente de otra clínica
// con solo conocer su id, aunque nunca vea su nombre/CURP en las listas.
export async function verificarAccesoPaciente(req, res, next) {
  if (req.alcance.esAdmin) return next();
  try {
    const [[paciente]] = await req.db.query(
      "SELECT unidad_servicio_id FROM paciente WHERE id = ?", [req.params.paciente_id]
    );
    if (!paciente) return res.status(404).json({ error: "Paciente no encontrado" });
    if (!unidadPermitida(req.alcance, paciente.unidad_servicio_id)) {
      return res.status(403).json({ error: "No tienes acceso a pacientes de otra clínica" });
    }
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al verificar acceso al paciente" });
  }
}
