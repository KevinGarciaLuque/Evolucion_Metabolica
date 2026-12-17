import { armarHistorial } from "../services/historialConsultas.js";
import { asegurarEsquema } from "../utils/asegurarEsquema.js";
import { guardarHojaConsulta } from "../services/hojaConsulta.js";
import { actualizarConsulta, cargarParaEditar, puedeEditar } from "../services/edicionConsulta.js";

export const getConsultasByPaciente = async (req, res) => {
  try {
    const { paciente_id } = req.params;
    const [rows] = await req.db.query(
      `SELECT c.*, m.nombre AS medico_nombre, m.ap_pat AS medico_ap_pat
       FROM consulta c
       LEFT JOIN medico m ON m.curp = c.medico_curp
       WHERE c.paciente_id = ?
       ORDER BY c.fecha_consulta DESC`,
      [paciente_id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener consultas" });
  }
};

export const createConsulta = async (req, res) => {
  try {
    const { paciente_id } = req.params;
    const {
      medico_curp, fecha_consulta, peso, estatura, imc,
      percentil, cintura, cadera, indice_cc, pa_sistolica, pa_diastolica
    } = req.body;

    const imcCalc = imc || (peso && estatura ? (peso / (estatura * estatura)).toFixed(2) : null);

    const [result] = await req.db.query(
      `INSERT INTO consulta (
        paciente_id, medico_curp, fecha_consulta, peso, estatura, imc,
        percentil, cintura, cadera, indice_cc, pa_sistolica, pa_diastolica, usuario_id
       ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        paciente_id, medico_curp, fecha_consulta,
        peso || null, estatura || null, imcCalc || null,
        percentil || null, cintura || null, cadera || null, indice_cc || null,
        pa_sistolica || null, pa_diastolica || null,
        req.usuario?.id || null
      ]
    );
    res.status(201).json({ id: result.insertId, message: "Consulta registrada" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al registrar consulta" });
  }
};

// Guarda la consulta completa (visita + secciones con datos) en una sola transacción.
export const createHojaConsulta = async (req, res) => {
  const { paciente_id } = req.params;
  let conn;
  try {
    await asegurarEsquema(req.db, req.usuario?.db_name || "mx");
    const medico = await medicoDelUsuario(req.db, req.usuario?.id);
    if (req.body?.medico_curp) {
      const [[existe]] = await req.db.query("SELECT curp FROM medico WHERE curp = ?", [req.body.medico_curp]);
      if (!existe) return res.status(400).json({ error: "El médico elegido no existe" });
    }
    conn = await req.db.getConnection();
    await conn.beginTransaction();
    const r = await guardarHojaConsulta(conn, {
      pacienteId: paciente_id,
      usuarioId: req.usuario?.id || null,
      medicoCurp: req.body?.medico_curp || medico?.curp || "",
      datos: req.body,
    });
    // Ya es parte del expediente: el borrador sobra
    await conn.query("DELETE FROM consulta_borrador WHERE paciente_id = ? AND usuario_id = ?", [paciente_id, req.usuario?.id || 0]);
    await conn.commit();
    res.status(201).json({ ...r, message: "Consulta registrada" });
  } catch (err) {
    if (conn) await conn.rollback();
    if (err.status) return res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: "Error al registrar la consulta" });
  } finally {
    if (conn) conn.release();
  }
};

// Historial: una visita por fecha con visita, laboratorio, tratamiento, complicaciones y educación.
export const getHistorialConsultas = async (req, res) => {
  try {
    await asegurarEsquema(req.db, req.usuario?.db_name || "mx");
    const visitas = await armarHistorial(req.db, req.params.paciente_id);
    const quien = await quienEdita(req);
    res.json(visitas.map((v) => ({ ...v, puede_editar: puedeEditar(v.visita, quien) })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener el historial de consultas" });
  }
};

async function quienEdita(req) {
  return { usuario: req.usuario, medicoCurp: (await medicoDelUsuario(req.db, req.usuario?.id))?.curp, soloLectura: req.alcance?.soloLectura };
}

/** La consulta y el permiso para corregirla; responde el error y devuelve null si no procede. */
async function consultaEditable(req, res) {
  const [[c]] = await req.db.query("SELECT * FROM consulta WHERE id = ? AND paciente_id = ?", [req.params.consulta_id, req.params.paciente_id]);
  if (!c) { res.status(404).json({ error: "La consulta no existe" }); return null; }
  if (!puedeEditar(c, await quienEdita(req))) { res.status(403).json({ error: "Solo quien registró la consulta o un administrador puede editarla" }); return null; }
  return c;
}

export const getConsultaParaEditar = async (req, res) => {
  try {
    await asegurarEsquema(req.db, req.usuario?.db_name || "mx");
    if (!(await consultaEditable(req, res))) return;
    res.json(await cargarParaEditar(req.db, req.params.paciente_id, req.params.consulta_id));
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ error: err.status ? err.message : "No se pudo abrir la consulta" });
  }
};

export const updateHojaConsulta = async (req, res) => {
  let conn;
  try {
    await asegurarEsquema(req.db, req.usuario?.db_name || "mx");
    if (!(await consultaEditable(req, res))) return;
    if (req.body?.medico_curp) {
      const [[existe]] = await req.db.query("SELECT curp FROM medico WHERE curp = ?", [req.body.medico_curp]);
      if (!existe) return res.status(400).json({ error: "El médico elegido no existe" });
    }
    conn = await req.db.getConnection();
    await conn.beginTransaction();
    const r = await actualizarConsulta(conn, {
      pacienteId: req.params.paciente_id, consultaId: req.params.consulta_id,
      usuarioId: req.usuario?.id || null, medicoCurp: req.body?.medico_curp, datos: req.body,
    });
    await conn.commit();
    res.json({ ...r, message: "Consulta actualizada" });
  } catch (err) {
    if (conn) await conn.rollback();
    if (err.status) return res.status(err.status).json({ error: err.message });
    if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ error: "Ya hay una evaluación de complicaciones registrada en esa fecha" });
    console.error(err);
    res.status(500).json({ error: "Error al actualizar la consulta" });
  } finally {
    if (conn) conn.release();
  }
};

// Médico vinculado al usuario que está capturando (usuario.recurso_humano_curp → medico).
async function medicoDelUsuario(db, usuarioId) {
  if (!usuarioId) return null;
  const [[m]] = await db.query(
    `SELECT m.curp, CONCAT_WS(' ', m.nombre, m.ap_pat, m.ap_mat) AS nombre
     FROM usuario u JOIN medico m ON m.curp = u.recurso_humano_curp WHERE u.id = ?`,
    [usuarioId]
  );
  return m || null;
}

// Todos los médicos, marcando los de la clínica del paciente (salen primero en el selector).
export const getMedicosConsulta = async (req, res) => {
  try {
    const [rows] = await req.db.query(
      `SELECT m.curp, CONCAT_WS(' ', m.nombre, m.ap_pat, m.ap_mat) AS nombre, m.especialidad, us.nombre AS clinica,
              (m.unidad_servicio_id <=> p.unidad_servicio_id
               OR EXISTS (SELECT 1 FROM usuario u WHERE u.recurso_humano_curp = m.curp AND u.unidad_servicio_id = p.unidad_servicio_id)
              ) AS de_la_clinica
         FROM medico m
         JOIN paciente p ON p.id = ?
         LEFT JOIN unidad_servicio_salud us ON us.id = m.unidad_servicio_id
        ORDER BY m.nombre, m.ap_pat, m.ap_mat`,
      [req.params.paciente_id]
    );
    res.json(rows.map((m) => ({ ...m, de_la_clinica: !!m.de_la_clinica })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener los médicos" });
  }
};

// Para mostrar en la hoja quién quedará registrado como médico de la consulta.
export const getMedicoActual = async (req, res) => {
  try {
    res.json(await medicoDelUsuario(req.db, req.usuario?.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener el médico" });
  }
};
