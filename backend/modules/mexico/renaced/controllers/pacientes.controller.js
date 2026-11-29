import { asegurarEsquema } from "../utils/asegurarEsquema.js";
import { condicionBusqueda, esErrorSinFulltext } from "../services/busquedaPacientes.js";
import { unidadPermitida } from "../middlewares/scopeClinica.js";
import { mayusNombre } from "../utils/nombres.js";

// Campos que identifican al paciente: los perfiles de consulta (nacional/estatal) no los reciben.
const CAMPOS_IDENTIDAD = [
  "expediente", "iniciales", "nombre", "ap_pat", "ap_mat", "curp", "fecha_nacimiento", "telefonos", "email",
  "calle_num", "colonia", "codigo_postal", "municipio_nacimiento", "aviso_ruta", "consentimiento_ruta",
];
const sinIdentidadPaciente = (p) => {
  const o = { ...p };
  for (const k of CAMPOS_IDENTIDAD) if (k in o) o[k] = null;
  o.identidad_oculta = true;
  return o;
};


export const getPacientes = async (req, res) => {
  try {
    const { busqueda, unidad_id, estatus_id, estado_residencia, municipio_residencia, page = 1, limit = 20 } = req.query;
    // Tope de página: nadie puede pedir miles de filas de una sola vez
    const lim = Math.min(100, Math.max(1, parseInt(limit) || 20));
    const pag = Math.max(1, parseInt(page) || 1);
    const offset = (pag - 1) * lim;
    const armar = (fulltext) => {
      let where = "WHERE 1=1";
      const params = [];
      // Sin identidad: solo se busca por folio (número); buscar por nombre o CURP revelaría si una persona está en el registro.
      const cond = condicionBusqueda(busqueda, { fulltext, soloFolio: req.alcance.anonimo });
      if (cond) { where += cond.sql; params.push(...cond.params); }
    // El admin de país puede filtrar por cualquier clínica (drill-down); el resto
    // queda forzado a su propia unidad sin importar lo que envíe el cliente.
    if (!req.alcance.esAdmin) {
      where += " AND p.unidad_servicio_id IN (?)";
      params.push(req.alcance.unidadId);
    } else if (unidad_id) {
      where += " AND p.unidad_servicio_id = ?"; params.push(unidad_id);
    }
    if (estatus_id) { where += " AND p.estatus_id = ?";        params.push(estatus_id); }
    if (estado_residencia)     { where += " AND p.estado_residencia = ?";     params.push(estado_residencia); }
    if (municipio_residencia) { where += " AND p.municipio_residencia = ?"; params.push(municipio_residencia); }

      return { where, params };
    };

    const consultar = async (fulltext) => {
      const { where, params } = armar(fulltext);
      const [rows] = await req.db.query(
        `SELECT p.id, p.expediente, p.folio_renaced, p.iniciales, p.nombre, p.ap_pat, p.ap_mat,
                p.sexo, p.fecha_nacimiento, p.curp,
                TIMESTAMPDIFF(YEAR, p.fecha_nacimiento, CURDATE()) AS edad,
                pe.descripcion AS estatus, p.estatus_id, p.fecha_alta, p.unidad_servicio_id,
                u.nombre AS unidad,
                (SELECT td.descripcion
                 FROM diagnostico d
                 JOIN cat_tipo_diabetes td ON td.id = d.tipo_diabetes_id
                 WHERE d.paciente_id = p.id
                 ORDER BY d.fecha_captura DESC LIMIT 1) AS tipo_diabetes
         FROM paciente p
         LEFT JOIN cat_paciente_estatus pe ON pe.id = p.estatus_id
         LEFT JOIN unidad_servicio_salud u  ON u.id  = p.unidad_servicio_id
         ${where}
         ORDER BY p.fecha_alta DESC
         LIMIT ? OFFSET ?`,
        [...params, lim, offset]
      );

      const [[{ total }]] = await req.db.query(
        `SELECT COUNT(*) AS total FROM paciente p ${where}`,
        params
      );

      return { rows, total };
    };

    let resultado;
    try {
      resultado = await consultar(true);
    } catch (err) {
      if (!esErrorSinFulltext(err)) throw err;
      resultado = await consultar(false); // índice FULLTEXT aún no creado: búsqueda anterior
    }
    const { rows, total } = resultado;

    res.json({ data: req.alcance.anonimo ? rows.map(sinIdentidadPaciente) : rows, total, page: pag, limit: lim });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener pacientes" });
  }
};

export const checkCurp = async (req, res) => {
  try {
    const curp = String(req.params.curp || "").toUpperCase().trim();
    const excludeId = req.query.exclude_id ? Number(req.query.exclude_id) : null;
    if (curp.length < 4) return res.json({ existe: false });
    if (req.alcance.anonimo) return res.status(403).json({ error: "Tu perfil no puede consultar CURP" });

    const [[paciente]] = await req.db.query(
      `SELECT id, nombre, ap_pat, ap_mat, curp, unidad_servicio_id
       FROM paciente
       WHERE curp = ? ${excludeId ? "AND id != ?" : ""}
       LIMIT 1`,
      excludeId ? [curp, excludeId] : [curp]
    );

    if (!paciente) return res.json({ existe: false });

    // Si el CURP pertenece a otra clínica, no se revela identidad del paciente
    // a un investigador que no debería verla — solo que el CURP ya está en uso.
    if (!unidadPermitida(req.alcance, paciente.unidad_servicio_id)) {
      return res.json({ existe: true, paciente: { id: paciente.id, curp: paciente.curp } });
    }
    res.json({ existe: true, paciente });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al validar CURP" });
  }
};

export const getPacienteById = async (req, res) => {
  try {
    const { id } = req.params;
    const [[paciente]] = await req.db.query(
      `SELECT p.*,
              TIMESTAMPDIFF(YEAR, p.fecha_nacimiento, CURDATE()) AS edad,
              pe.descripcion AS estatus,
              u.nombre AS unidad,
              CONCAT_WS(' ', md.nombre, md.ap_pat, md.ap_mat) AS medico_nombre
       FROM paciente p
       LEFT JOIN cat_paciente_estatus pe ON pe.id = p.estatus_id
       LEFT JOIN unidad_servicio_salud u  ON u.id  = p.unidad_servicio_id
       LEFT JOIN medico md ON md.curp = p.medico_curp
       WHERE p.id = ?`,
      [id]
    );
    if (!paciente) return res.status(404).json({ error: "Paciente no encontrado" });
    if (!unidadPermitida(req.alcance, paciente.unidad_servicio_id)) {
      return res.status(403).json({ error: "No tienes acceso a pacientes de otra clínica" });
    }

    const [diagnostico] = await req.db.query(
      `SELECT d.*, td.descripcion AS tipo_diabetes,
              tdo.descripcion AS tipo_diabetes_otra
       FROM diagnostico d
       LEFT JOIN cat_tipo_diabetes       td  ON td.id  = d.tipo_diabetes_id
       LEFT JOIN cat_tipo_diabetes_otras tdo ON tdo.id = d.tipo_diabetes_otra_id
       WHERE d.paciente_id = ?
       ORDER BY d.fecha_captura ASC LIMIT 1`,
      [id]
    );

    const ficha = { ...paciente, diagnostico: diagnostico[0] || null };
    res.json(req.alcance.anonimo ? sinIdentidadPaciente(ficha) : ficha);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener paciente" });
  }
};

async function claveEstablecimientoDeUnidad(db, unidadId) {
  if (!unidadId) return null;
  const [[u]] = await db.query("SELECT establecimiento_cve FROM unidad_servicio_salud WHERE id = ?", [unidadId]);
  return u?.establecimiento_cve || null;
}

// Clínicas que el usuario puede asignar a un paciente: el admin de país ve todas las activas;
// los demás perfiles solo la suya (y en el formulario no se muestra el selector).
export const getUnidadesParaPaciente = async (req, res) => {
  try {
    const admin = req.alcance.esAdmin;
    if (!admin && !req.alcance.unidadId) return res.json({ admin: false, unidades: [] });
    const [unidades] = await req.db.query(
      `SELECT id, nombre, establecimiento_cve FROM unidad_servicio_salud
       WHERE activo = 1 ${admin ? "" : "AND id IN (?)"} ORDER BY nombre`,
      admin ? [] : [req.alcance.unidadId]
    );
    res.json({ admin: !!admin, unidades });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener clínicas" });
  }
};

export const createPaciente = async (req, res) => {
  const conn = await req.db.getConnection();
  try {
    await asegurarEsquema(req.db, req.usuario?.db_name || "mx");
    const {
      tipo_diabetes_id, tipo_diabetes_otra_id,
      expediente, iniciales, nombre, ap_pat, ap_mat, sexo, fecha_nacimiento, curp,
      estado_nacimiento, municipio_nacimiento, pais_nacimiento_id,
      nivel_ingresos_id, nivel_educativo_id, anios_estudio, estado_residencia,
      municipio_residencia, colonia, calle_num, codigo_postal,
      telefonos, email, seguro_medico_id, establecimiento_cve,
      unidad_servicio_id, tiene_aviso_privacidad, tiene_consentimiento, medico_curp,
    } = req.body;

    // La clínica la elige el admin de país; los demás perfiles registran en la suya.
    // La clave del establecimiento sale de la clínica, no se captura a mano.
    const unidadFinal = req.alcance.esAdmin ? (unidad_servicio_id || null) : req.alcance.unidadId;
    const establecimientoFinal = (await claveEstablecimientoDeUnidad(conn, unidadFinal)) || establecimiento_cve || null;

    // Sin médico elegido, se usa el médico vinculado al usuario que registra (si lo tiene)
    let medicoVinculado = null;
    if (!medico_curp && req.usuario?.id) {
      const [[mv]] = await conn.query("SELECT m.curp FROM usuario u JOIN medico m ON m.curp = u.recurso_humano_curp WHERE u.id = ?", [req.usuario.id]);
      medicoVinculado = mv?.curp || null;
    }

    await conn.beginTransaction();

    // Folio secuencial fijo: se bloquea la fila de mayor folio para serializar
    // las altas concurrentes y evitar que dos pacientes reciban el mismo número.
    const [[{ siguienteFolio }]] = await conn.query(
      "SELECT COALESCE(MAX(folio_renaced), 0) + 1 AS siguienteFolio FROM paciente FOR UPDATE"
    );

    const [result] = await conn.query(
      `INSERT INTO paciente (
        expediente, folio_renaced, iniciales, nombre, ap_pat, ap_mat, sexo, fecha_nacimiento, curp,
        estado_nacimiento, municipio_nacimiento, pais_nacimiento_id,
        nivel_ingresos_id, nivel_educativo_id, anios_estudio, estado_residencia,
        municipio_residencia, colonia, calle_num, codigo_postal,
        telefonos, email, seguro_medico_id, establecimiento_cve,
        unidad_servicio_id, tiene_aviso_privacidad, tiene_consentimiento, medico_curp, estatus_id
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`,
      [
        expediente || null,
        siguienteFolio,
        iniciales  || null,
        mayusNombre(nombre), mayusNombre(ap_pat), mayusNombre(ap_mat) || null, sexo,
        fecha_nacimiento || null,
        curp ? curp.toUpperCase().trim() : null,
        estado_nacimiento    || null, municipio_nacimiento || null,
        pais_nacimiento_id   || null,
        nivel_ingresos_id    || null, nivel_educativo_id || null,
        anios_estudio === "" || anios_estudio == null ? null : Number(anios_estudio),
        estado_residencia    || null, municipio_residencia || null,
        colonia              || null, calle_num  || null, codigo_postal || null,
        telefonos            || null, email      || null,
        seguro_medico_id     || null, establecimientoFinal,
        // El médico/asistente/enfermera solo puede registrar pacientes en su propia
        // clínica; solo el admin de país puede asignar libremente la unidad.
        unidadFinal,
        tiene_aviso_privacidad ? 1 : 0,
        tiene_consentimiento   ? 1 : 0,
        medico_curp || medicoVinculado || null,
      ]
    );

    const pacienteId = result.insertId;

    if (tipo_diabetes_id) {
      await conn.query(
        `INSERT INTO diagnostico (paciente_id, tipo_diabetes_id, tipo_diabetes_otra_id, usuario_id)
         VALUES (?, ?, ?, ?)`,
        [pacienteId, tipo_diabetes_id, tipo_diabetes_otra_id || null, req.usuario?.id || null]
      );
    }

    await conn.commit();
    res.status(201).json({ id: pacienteId, message: "Paciente registrado correctamente" });
  } catch (err) {
    await conn.rollback();
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Ya existe un paciente con ese CURP" });
    }
    console.error(err);
    res.status(500).json({ error: "Error al registrar paciente" });
  } finally {
    conn.release();
  }
};

export const updatePaciente = async (req, res) => {
  const conn = await req.db.getConnection();
  try {
    await asegurarEsquema(req.db, req.usuario?.db_name || "mx");
    const { id } = req.params;
    const campos = req.body;
    const { tipo_diabetes_id, tipo_diabetes_otra_id } = campos;

    const [[actual]] = await conn.query("SELECT unidad_servicio_id FROM paciente WHERE id = ?", [id]);
    if (!actual) { conn.release(); return res.status(404).json({ error: "Paciente no encontrado" }); }
    if (!unidadPermitida(req.alcance, actual.unidad_servicio_id)) {
      conn.release();
      return res.status(403).json({ error: "No tienes acceso a pacientes de otra clínica" });
    }

    // Si el admin cambia la clínica, la clave del establecimiento se toma de ella.
    if (req.alcance.esAdmin && "unidad_servicio_id" in campos) {
      campos.unidad_servicio_id = campos.unidad_servicio_id || null;
      campos.establecimiento_cve = (await claveEstablecimientoDeUnidad(conn, campos.unidad_servicio_id || null)) || null;
    }

    const permitidos = [
      "expediente","iniciales","nombre","ap_pat","ap_mat","sexo",
      "fecha_nacimiento","curp","estado_nacimiento","municipio_nacimiento",
      "pais_nacimiento_id","nivel_ingresos_id","nivel_educativo_id","anios_estudio",
      "estado_residencia","municipio_residencia","colonia","calle_num",
      "codigo_postal","telefonos","email","seguro_medico_id",
      "establecimiento_cve","medico_curp",
      // Solo el admin de país puede reasignar la clínica de un paciente.
      ...(req.alcance.esAdmin ? ["unidad_servicio_id"] : []),
      "tiene_aviso_privacidad","tiene_consentimiento","estatus_id",
    ];

    const sets = [];
    const vals = [];
    for (const k of permitidos) {
      if (k in campos) {
        sets.push(`${k} = ?`);
        vals.push(k === "curp" && campos[k] ? campos[k].toUpperCase().trim() : ["nombre", "ap_pat", "ap_mat"].includes(k) ? (mayusNombre(campos[k]) || null) : k === "medico_curp" ? (campos[k] || null) : campos[k]);
      }
    }
    if (!sets.length && tipo_diabetes_id === undefined) {
      return res.status(400).json({ error: "Sin campos para actualizar" });
    }

    await conn.beginTransaction();

    if (sets.length) {
      vals.push(id);
      await conn.query(`UPDATE paciente SET ${sets.join(", ")} WHERE id = ?`, vals);
    }

    if (tipo_diabetes_id !== undefined) {
      const [[existing]] = await conn.query(
        `SELECT id FROM diagnostico WHERE paciente_id = ? ORDER BY fecha_captura ASC LIMIT 1`,
        [id]
      );
      if (existing) {
        await conn.query(
          `UPDATE diagnostico
           SET tipo_diabetes_id = ?, tipo_diabetes_otra_id = ?
           WHERE id = ?`,
          [tipo_diabetes_id || null, tipo_diabetes_otra_id || null, existing.id]
        );
      } else {
        await conn.query(
          `INSERT INTO diagnostico (paciente_id, tipo_diabetes_id, tipo_diabetes_otra_id, usuario_id)
           VALUES (?, ?, ?, ?)`,
          [id, tipo_diabetes_id || null, tipo_diabetes_otra_id || null, req.usuario?.id || null]
        );
      }
    }

    await conn.commit();
    res.json({ message: "Paciente actualizado" });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ error: "Error al actualizar paciente" });
  } finally {
    conn.release();
  }
};

/** Médicos que se pueden elegir como "Médico tratante o supervisor": los de la clínica del paciente (el admin elige la clínica con ?unidad_id=). */
export const getMedicosParaPaciente = async (req, res) => {
  try {
    const unidad = req.alcance.esAdmin ? (req.query.unidad_id || null) : req.alcance.unidadId;
    const filtro = unidad ? `WHERE unidad_servicio_id IN (?)
         OR curp IN (SELECT recurso_humano_curp FROM usuario WHERE unidad_servicio_id IN (?) AND recurso_humano_curp IS NOT NULL)` : "";
    const [rows] = await req.db.query(
      `SELECT curp, CONCAT_WS(' ', nombre, ap_pat, ap_mat) AS nombre FROM medico ${filtro} ORDER BY ap_pat, ap_mat, nombre`,
      unidad ? [unidad, unidad] : []
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener médicos" });
  }
};
