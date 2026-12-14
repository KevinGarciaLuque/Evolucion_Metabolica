
import { asegurarEsquema } from "../utils/asegurarEsquema.js";

// Campos que se guardan en antecedentes_go. Los embarazos previos (una fila por gesta) van aparte,
// en antecedente_embarazo; la sección Embarazo es otra cosa (seguimiento de embarazos actuales).
const CAMPOS = [
  "menarca", "num_embarazos", "fum", "visa", "mac", "mac_metodos", "peso_4000",
  "menopausia", "menopausia_fecha", "tipo_menopausia", "trh", "observaciones",
];

export const getAntecedentesGO = async (req, res) => {
  try {
    const [rows] = await req.db.query(
      "SELECT * FROM antecedentes_go WHERE paciente_id = ?",
      [req.params.paciente_id]
    );
    const [embarazos] = await req.db.query(
      `SELECT num_embarazo, desenlace, DATE_FORMAT(fecha, '%Y-%m-%d') AS fecha, con_diabetes
         FROM antecedente_embarazo WHERE paciente_id = ? ORDER BY num_embarazo, id`,
      [req.params.paciente_id]
    );
    // Lo del sistema anterior puede tener gestas sin más antecedentes capturados
    res.json(rows[0] || embarazos.length ? { ...rows[0], embarazos } : null);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener antecedentes G.O." });
  }
};

async function guardarEmbarazos(db, pacienteId, filas) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("DELETE FROM antecedente_embarazo WHERE paciente_id = ?", [pacienteId]);
    for (const [i, e] of filas.entries()) {
      await conn.query(
        "INSERT INTO antecedente_embarazo (paciente_id, num_embarazo, desenlace, fecha, con_diabetes) VALUES (?,?,?,?,?)",
        [pacienteId, i + 1, e?.desenlace || null, e?.fecha || null, e?.con_diabetes || null]
      );
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export const saveAntecedentesGO = async (req, res) => {
  try {
    const { paciente_id } = req.params;
    const f = req.body || {};
    await asegurarEsquema(req.db, req.usuario?.db_name || "mx");

    // Solo columnas que realmente existen (la tabla puede variar según la importación)
    const [info] = await req.db.query("SHOW COLUMNS FROM antecedentes_go");
    const existentes = new Set(info.map((c) => c.Field));
    const campos = CAMPOS.filter((c) => existentes.has(c));

    const cols  = ["paciente_id", ...campos];
    const vals  = [paciente_id, ...campos.map((c) => (f[c] === "" || f[c] === undefined ? null : f[c]))];
    const ph    = cols.map(() => "?").join(",");
    const onDup = campos.map((c) => `${c}=VALUES(${c})`).join(",");

    await req.db.query(
      `INSERT INTO antecedentes_go (${cols.join(",")}) VALUES (${ph}) ON DUPLICATE KEY UPDATE ${onDup}`,
      vals
    );
    // Solo se reemplazan las gestas si el formulario las envía (si no, se conservan)
    if (Array.isArray(f.embarazos)) await guardarEmbarazos(req.db, paciente_id, f.embarazos.slice(0, 10));
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al guardar antecedentes G.O." });
  }
};
