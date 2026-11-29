import bcrypt from "bcryptjs";
import { asegurarEsquema } from "../utils/asegurarEsquema.js";

// perfil_id permitidos al crear/editar. Un admin de país no puede ascender a
// nadie a Administrador desde esta pantalla (evita auto-escalada de privilegios);
// el Super Admin (sesión de impersonación, req.usuario.super_admin) sí puede,
// porque es quien reparte el rol de admin de cada país.
const PERFIL_ADMIN_CLINICA = 6;
const PERFIL_CONSULTA_NACIONAL = 7; // ve todo el país en solo lectura; no pertenece a una clínica
const PERFIL_CONSULTA_ESTATAL = 8;  // ve solo su estado, en solo lectura y sin identidad del paciente (≈ ESTATAL del sistema anterior)
const SIN_CLINICA = [1, PERFIL_CONSULTA_NACIONAL, PERFIL_CONSULTA_ESTATAL];
const PERFILES_BASE = [2, 3, 4, 5]; // Médico, Asistente, Enfermera, Investigador de Clínica

// Administrador de Clínica (perfil 6): solo gestiona a su propio personal, en su clínica.
const esAdminClinica = (req) => req.usuario?.perfil_id === PERFIL_ADMIN_CLINICA && !req.usuario?.super_admin;
const clinicaPropia = (req) => req.usuario?.unidad_servicio_id ?? null;

function perfilesPermitidos(req) {
  if (req.usuario?.super_admin) return [1, PERFIL_ADMIN_CLINICA, PERFIL_CONSULTA_NACIONAL, PERFIL_CONSULTA_ESTATAL, ...PERFILES_BASE];
  if (esAdminClinica(req)) return PERFILES_BASE; // no puede crear administradores
  return [PERFIL_ADMIN_CLINICA, PERFIL_CONSULTA_NACIONAL, PERFIL_CONSULTA_ESTATAL, ...PERFILES_BASE];
}
const MSG_PERFIL_INVALIDO = "Perfil no válido (1=Administrador*, 6=Administrador de Clínica, 7=Consulta nacional, 8=Consulta estatal, 2=Médico, 3=Asistente, 4=Enfermera, 5=Investigador de Clínica) — *solo el Super Admin puede asignar Administrador";

// Un Administrador de Clínica solo puede ver/editar usuarios de su clínica que no sean administradores.
function fueraDeAlcance(req, u) {
  if (!esAdminClinica(req)) return false;
  return u.unidad_servicio_id !== clinicaPropia(req) || [1, PERFIL_ADMIN_CLINICA].includes(u.perfil_id);
}
const MSG_SIN_ALCANCE = "No tienes permiso sobre este usuario: solo puedes gestionar al personal de tu clínica";

export async function getUsuarios(req, res) {
  try {
    await asegurarEsquema(req.db, req.usuario?.db_name || "mx"); // garantiza el perfil 6
    const [rows] = await req.db.query(
      `SELECT u.id, u.username, u.nombre_completo, u.email, u.perfil_id,
              u.unidad_servicio_id, us.nombre AS unidad_nombre, u.estado_cve,
              u.recurso_humano_curp, CONCAT_WS(' ', m.nombre, m.ap_pat, m.ap_mat) AS medico_nombre,
              u.activo, u.gestiona_cuentas, u.ultimo_acceso, p.nombre AS perfil_nombre
       FROM usuario u
       JOIN perfil p ON p.id = u.perfil_id
       LEFT JOIN unidad_servicio_salud us ON us.id = u.unidad_servicio_id
       LEFT JOIN medico m ON m.curp = u.recurso_humano_curp
       ${esAdminClinica(req) ? "WHERE u.unidad_servicio_id = ?" : ""}
       ORDER BY u.nombre_completo`,
      esAdminClinica(req) ? [clinicaPropia(req)] : []
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener usuarios" });
  }
}

/** Catálogo de médicos (para vincular un usuario con su CURP profesional). */
export async function getMedicos(req, res) {
  try {
    const propia = esAdminClinica(req);
    const [rows] = await req.db.query(
      `SELECT curp, CONCAT_WS(' ', nombre, ap_pat, ap_mat) AS nombre, cedula_prof
       FROM medico
       ${propia ? `WHERE unidad_servicio_id = ?
          OR curp IN (SELECT recurso_humano_curp FROM usuario WHERE unidad_servicio_id = ? AND recurso_humano_curp IS NOT NULL)` : ""}
       ORDER BY ap_pat, ap_mat, nombre`,
      propia ? [clinicaPropia(req), clinicaPropia(req)] : []
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener médicos" });
  }
}

/** Devuelve la CURP si existe en medico; null si viene vacía; lanza error 400 si no existe. */
async function validarMedico(db, curp) {
  if (!curp) return null;
  const [[m]] = await db.query("SELECT curp FROM medico WHERE curp = ?", [curp]);
  if (!m) { const e = new Error("El médico seleccionado no existe en el catálogo"); e.status = 400; throw e; }
  return m.curp;
}

export async function getUsuarioById(req, res) {
  try {
    await asegurarEsquema(req.db, req.usuario?.db_name || "mx");
    const [[row]] = await req.db.query(
      `SELECT u.id, u.username, u.nombre_completo, u.email, u.perfil_id,
              u.unidad_servicio_id, us.nombre AS unidad_nombre, u.estado_cve,
              u.recurso_humano_curp, CONCAT_WS(' ', m.nombre, m.ap_pat, m.ap_mat) AS medico_nombre,
              u.activo, u.gestiona_cuentas, u.ultimo_acceso, p.nombre AS perfil_nombre
       FROM usuario u
       JOIN perfil p ON p.id = u.perfil_id
       LEFT JOIN unidad_servicio_salud us ON us.id = u.unidad_servicio_id
       LEFT JOIN medico m ON m.curp = u.recurso_humano_curp
       WHERE u.id = ?`,
      [req.params.id]
    );
    if (!row) return res.status(404).json({ error: "Usuario no encontrado" });
    if (fueraDeAlcance(req, row)) return res.status(403).json({ error: MSG_SIN_ALCANCE });
    res.json(row);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener usuario" });
  }
}

export async function createUsuario(req, res) {
  const { nombre_completo, username, email, password, perfil_id, recurso_humano_curp } = req.body;
  // El Administrador de Clínica solo crea personal en su propia clínica, sin importar el body.
  const unidad_servicio_id = esAdminClinica(req) ? clinicaPropia(req) : req.body.unidad_servicio_id;

  if (!nombre_completo || !username || !password || !perfil_id) {
    return res.status(400).json({ error: "nombre_completo, username, contraseña y perfil son requeridos" });
  }
  if (!perfilesPermitidos(req).includes(Number(perfil_id))) {
    return res.status(400).json({ error: MSG_PERFIL_INVALIDO });
  }
  const esAdministrador = SIN_CLINICA.includes(Number(perfil_id));
  // Médico, Asistente, Enfermera e Investigador de Clínica solo ven su propia
  // clínica — deben tener una asignada. Un Administrador no pertenece a ninguna.
  if (!esAdministrador && !unidad_servicio_id) {
    return res.status(400).json({ error: "Debes asignar una clínica al usuario" });
  }
  // Consulta estatal: obligatorio el estado al que se limita.
  const estado_cve = Number(perfil_id) === PERFIL_CONSULTA_ESTATAL ? String(req.body.estado_cve || "").padStart(2, "0") : null;
  if (Number(perfil_id) === PERFIL_CONSULTA_ESTATAL && !/^\d{2}$/.test(estado_cve || "")) {
    return res.status(400).json({ error: "El perfil Consulta estatal requiere un estado" });
  }

  try {
    const [exist] = await req.db.query(
      "SELECT id FROM usuario WHERE username = ? OR (email = ? AND email IS NOT NULL AND email != '')",
      [username, email || ""]
    );
    if (exist.length > 0) {
      return res.status(409).json({ error: "Ya existe un usuario con ese username o email" });
    }

    let clinicaId = null;
    if (!esAdministrador) {
      const [[clinica]] = await req.db.query(
        "SELECT id FROM unidad_servicio_salud WHERE id = ? AND activo = 1", [unidad_servicio_id]
      );
      if (!clinica) return res.status(400).json({ error: "La clínica indicada no existe o está inactiva" });
      clinicaId = unidad_servicio_id;
    }

    const curpMedico = await validarMedico(req.db, recurso_humano_curp);
    const hash = await bcrypt.hash(password, 10);
    const [result] = await req.db.query(
      `INSERT INTO usuario (username, password_hash, nombre_completo, email, perfil_id, unidad_servicio_id, recurso_humano_curp, estado_cve, activo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [username, hash, nombre_completo, email || null, perfil_id, clinicaId, curpMedico, estado_cve]
    );

    if (req.usuario?.super_admin && req.body.gestiona_cuentas !== undefined && [1, 6].includes(Number(perfil_id))) {
      await req.db.query("UPDATE usuario SET gestiona_cuentas = ? WHERE id = ?", [req.body.gestiona_cuentas ? 1 : 0, result.insertId]);
    }
    res.status(201).json({ id: result.insertId, message: "Usuario creado correctamente" });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: "Error al crear usuario" });
  }
}

export async function updateUsuario(req, res) {
  const { id } = req.params;
  const { nombre_completo, username, email, password, perfil_id, activo, recurso_humano_curp } = req.body;
  const unidad_servicio_id = esAdminClinica(req) ? undefined : req.body.unidad_servicio_id; // su clínica no se cambia

  if (perfil_id !== undefined && !perfilesPermitidos(req).includes(Number(perfil_id))) {
    return res.status(400).json({ error: MSG_PERFIL_INVALIDO });
  }

  try {
    const [[current]] = await req.db.query("SELECT id, perfil_id, unidad_servicio_id, recurso_humano_curp FROM usuario WHERE id = ?", [id]);
    if (!current) return res.status(404).json({ error: "Usuario no encontrado" });
    if (fueraDeAlcance(req, current)) return res.status(403).json({ error: MSG_SIN_ALCANCE });

    // Perfil resultante tras esta actualización (el nuevo si se envía, si no el actual).
    const perfilFinal = perfil_id !== undefined ? Number(perfil_id) : current.perfil_id;
    const esAdministrador = SIN_CLINICA.includes(perfilFinal);

    // Estado del perfil Consulta estatal (se limpia en los demás perfiles).
    let estadoFinal = null;
    if (perfilFinal === PERFIL_CONSULTA_ESTATAL) {
      const [[act]] = await req.db.query("SELECT estado_cve FROM usuario WHERE id = ?", [id]);
      estadoFinal = req.body.estado_cve !== undefined ? String(req.body.estado_cve || "").padStart(2, "0") : act?.estado_cve;
      if (!/^\d{2}$/.test(estadoFinal || "")) return res.status(400).json({ error: "El perfil Consulta estatal requiere un estado" });
    }

    if (!esAdministrador && unidad_servicio_id !== undefined && !unidad_servicio_id) {
      return res.status(400).json({ error: "Debes asignar una clínica al usuario" });
    }

    // Check username/email conflict on other users
    if (username || email) {
      const [conflict] = await req.db.query(
        "SELECT id FROM usuario WHERE (username = ? OR (email = ? AND email IS NOT NULL AND email != '')) AND id != ?",
        [username || "", email || "", id]
      );
      if (conflict.length > 0) {
        return res.status(409).json({ error: "Ya existe otro usuario con ese username o email" });
      }
    }

    // Un Administrador no pertenece a ninguna clínica — se limpia sin importar
    // lo que haya venido en el body. Si no es admin y no mandaron clínica en este
    // request, se conserva la que ya tenía; si mandaron una nueva, se valida.
    let unidadFinal = current.unidad_servicio_id;
    if (esAdministrador) {
      unidadFinal = null;
    } else if (unidad_servicio_id !== undefined) {
      const [[clinica]] = await req.db.query(
        "SELECT id FROM unidad_servicio_salud WHERE id = ? AND activo = 1", [unidad_servicio_id]
      );
      if (!clinica) return res.status(400).json({ error: "La clínica indicada no existe o está inactiva" });
      unidadFinal = unidad_servicio_id;
    }

    let passwordClause = "";
    const params = [];

    if (password) {
      const hash = await bcrypt.hash(password, 10);
      passwordClause = ", password_hash = ?";
      params.push(hash);
    }

    // Sin el campo en la petición se conserva; vacío = desvincular
    const curpFinal = recurso_humano_curp === undefined ? current.recurso_humano_curp : await validarMedico(req.db, recurso_humano_curp);

    await req.db.query(
      `UPDATE usuario SET
        nombre_completo    = COALESCE(?, nombre_completo),
        username           = COALESCE(?, username),
        email              = COALESCE(?, email),
        perfil_id          = COALESCE(?, perfil_id),
        unidad_servicio_id = ?,
        recurso_humano_curp = ?,
        estado_cve         = ?,
        activo             = COALESCE(?, activo)
        ${passwordClause}
       WHERE id = ?`,
      [nombre_completo || null, username || null, email || null,
       perfil_id ?? null, unidadFinal, curpFinal, estadoFinal, activo ?? null, ...params, id]
    );

    if (req.usuario?.super_admin && req.body.gestiona_cuentas !== undefined) {
      await req.db.query("UPDATE usuario SET gestiona_cuentas = ? WHERE id = ?", [req.body.gestiona_cuentas ? 1 : 0, id]);
    }
    res.json({ message: "Usuario actualizado correctamente" });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: "Error al actualizar usuario" });
  }
}

export async function toggleUsuario(req, res) {
  const { id } = req.params;
  try {
    const [[u]] = await req.db.query("SELECT id, activo FROM usuario WHERE id = ?", [id]);
    if (!u) return res.status(404).json({ error: "Usuario no encontrado" });
    const [[destino]] = await req.db.query("SELECT unidad_servicio_id, perfil_id FROM usuario WHERE id = ?", [id]);
    if (fueraDeAlcance(req, destino)) return res.status(403).json({ error: MSG_SIN_ALCANCE });

    // Prevent self-deactivation
    if (u.id === req.usuario?.id) {
      return res.status(400).json({ error: "No puedes desactivar tu propia cuenta" });
    }

    const nuevoEstado = u.activo ? 0 : 1;
    await req.db.query("UPDATE usuario SET activo = ? WHERE id = ?", [nuevoEstado, id]);
    res.json({ activo: nuevoEstado, message: nuevoEstado ? "Usuario activado" : "Usuario desactivado" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al cambiar estado del usuario" });
  }
}
