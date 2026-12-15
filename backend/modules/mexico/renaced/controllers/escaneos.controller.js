import { parsearPDFRenaced, MONITORES } from "../services/pdfParserRenaced.js";
import { clasificarISPAD } from "../../../../shared/utils/helpers.js";

// Columnas persistidas en escaneo_mcg (además de id, paciente_id, numero_registro,
// clasificacion y creado_en que se calculan aparte).
const COLS = [
  "fecha", "monitor", "periodo_dias", "periodo_tipo", "fecha_inicio", "fecha_fin",
  "glucosa_promedio", "gmi", "cv", "desv_std", "tiempo_activo", "escaneos_dia",
  "tir", "tar", "tar_muy_alto", "tar_alto", "tbr", "tbr_bajo", "tbr_muy_bajo",
  "gri", "eventos_hipoglucemia", "duracion_hipoglucemia",
  "archivo_pdf", "texto_extraido", "comentarios",
];
// "extras" (datos propios de cada monitor: insulina, etc.) se guarda como JSON aparte.

const FECHAS = new Set(["fecha", "fecha_inicio", "fecha_fin"]);
const TEXTOS = new Set(["monitor", "periodo_tipo", "archivo_pdf", "texto_extraido", "comentarios"]);

// Acepta AAAA-MM-DD (incluso con hora) o DD/MM/AAAA (o AA); devuelve AAAA-MM-DD o null si no es una fecha válida.
function normalizarFecha(v) {
  const s = String(v).trim();
  let a, m, d;
  let r = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (r) [, a, m, d] = r;
  else if ((r = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/))) {
    [, d, m, a] = r;
    if (a.length === 2) a = "20" + a;
  } else return null;
  const f = new Date(Date.UTC(+a, +m - 1, +d));
  if (f.getUTCFullYear() !== +a || f.getUTCMonth() !== +m - 1 || f.getUTCDate() !== +d) return null;
  return `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

// Devuelve el valor listo para MySQL; lanza { campo } si no se puede interpretar.
function limpiarCampo(c, v) {
  if (v === "" || v === undefined || v === null) return null;
  if (FECHAS.has(c)) {
    const f = normalizarFecha(v);
    if (!f) throw Object.assign(new Error(`Fecha no válida en "${c}"`), { campo: c });
    return f;
  }
  if (TEXTOS.has(c)) return v;
  const n = parseFloat(String(v).replace(",", ".").replace("%", "").trim());
  if (!Number.isFinite(n)) throw Object.assign(new Error(`Valor no numérico en "${c}"`), { campo: c });
  return n;
}

// Sin tiempo en rango no se clasifica: tomarlo como 0 % marcaba "alto riesgo" a un reporte mal leído.
const clasificar = (tir, tar, tbr, gmi) =>
  Number.isFinite(parseFloat(tir))
    ? clasificarISPAD(parseFloat(tir), parseFloat(tar) || 0, parseFloat(tbr) || 0, gmi ? parseFloat(gmi) : null)
    : null;

/**
 * Sube un PDF de monitoreo continuo de glucosa, lo parsea y devuelve los datos
 * extraídos para que el médico los revise antes de guardar.
 */
export async function subirYParsear(req, res) {
  if (!req.file) return res.status(400).json({ error: "No se adjuntó ningún archivo PDF" });

  const pacienteId = req.params.pacienteId;

  try {
    const [pac] = await req.db.query("SELECT id FROM paciente WHERE id = ?", [pacienteId]);
    if (pac.length === 0) return res.status(404).json({ error: "Paciente no encontrado" });

    const datos = await parsearPDFRenaced(req.file.path, req.query.tipo || undefined);

    const clasificacion = clasificar(datos.tir, datos.tar, datos.tbr, datos.gmi);

    // Mismo periodo del mismo monitor ya guardado para este paciente
    let repetido = null;
    if (datos.fecha_inicio && datos.fecha_fin) {
      const [[previo]] = await req.db.query(
        `SELECT DATE_FORMAT(fecha, '%d/%m/%Y') AS fecha FROM escaneo_mcg
          WHERE paciente_id = ? AND monitor = ? AND fecha_inicio = ? AND fecha_fin = ? ORDER BY id LIMIT 1`,
        [pacienteId, datos.monitor, datos.fecha_inicio, datos.fecha_fin]
      );
      repetido = previo?.fecha ?? null;
    }

    res.json({
      archivo: req.file.filename,
      repetido,
      datos: { ...datos, clasificacion },
      mensaje: "PDF procesado. Revisa los datos y confirma para guardar.",
    });
  } catch (err) {
    console.error("Error al parsear PDF RENACED:", err);
    const status = err.code === "FORMATO_NO_RECONOCIDO" ? 422 : 500;
    res.status(status).json({ error: err.message || "Error al procesar el PDF" });
  }
}

/**
 * Guarda el escaneo revisado por el médico como un registro en escaneo_mcg.
 */
export async function confirmarEscaneo(req, res) {
  const b = req.body;
  const paciente_id = b.paciente_id;
  if (!paciente_id || !b.fecha)
    return res.status(400).json({ error: "Paciente y fecha son obligatorios" });

  const clasificacion = clasificar(b.tir, b.tar, b.tbr, b.gmi);

  // Validar y normalizar antes de abrir la transacción
  const valores = {};
  try {
    for (const c of COLS) if (c in b) valores[c] = limpiarCampo(c, b[c]);
  } catch (e) {
    return res.status(400).json({ error: `${e.message}. Corrígelo y vuelve a guardar.` });
  }
  if (!valores.fecha) return res.status(400).json({ error: "La fecha de captura es obligatoria" });

  const conn = await req.db.getConnection();
  try {
    await conn.beginTransaction();

    const [[{ nextId }]] = await conn.query(
      "SELECT COALESCE(MAX(id),0)+1 AS nextId FROM escaneo_mcg"
    );
    const [[{ nreg }]] = await conn.query(
      "SELECT COALESCE(MAX(numero_registro),0)+1 AS nreg FROM escaneo_mcg WHERE paciente_id = ?",
      [paciente_id]
    );

    const cols = ["id", "paciente_id", "numero_registro", "clasificacion"];
    const ph = ["?", "?", "?", "?"];
    const vals = [nextId, paciente_id, nreg, clasificacion];

    for (const c of COLS) {
      if (c in valores) { cols.push(c); ph.push("?"); vals.push(valores[c]); }
    }
    if (Array.isArray(b.extras) && b.extras.length) {
      cols.push("extras"); ph.push("?"); vals.push(JSON.stringify(b.extras));
    }

    await conn.query(
      `INSERT INTO escaneo_mcg (${cols.join(",")}) VALUES (${ph.join(",")})`,
      vals
    );
    await conn.commit();

    res.status(201).json({ id: nextId, numero_registro: nreg, clasificacion, mensaje: "Escaneo guardado" });
  } catch (err) {
    await conn.rollback();
    console.error("Error al guardar escaneo RENACED:", err.code, err.sqlMessage || err.message);
    // Errores de datos de MySQL: se indica qué campo no cabe o no es válido
    const datos = ["ER_WARN_DATA_OUT_OF_RANGE", "ER_DATA_TOO_LONG", "ER_TRUNCATED_WRONG_VALUE",
      "ER_TRUNCATED_WRONG_VALUE_FOR_FIELD", "WARN_DATA_TRUNCATED"].includes(err.code);
    const campo = (err.sqlMessage || "").match(/column '([^']+)'/i)?.[1];
    res.status(datos ? 400 : 500).json({
      error: datos
        ? `Un valor no es válido${campo ? ` en "${campo}"` : ""}. Revisa los datos y vuelve a guardar.`
        : "Error al guardar el escaneo",
    });
  } finally {
    conn.release();
  }
}

/** Lista los escaneos de un paciente, más reciente primero. */
export async function getEscaneosByPaciente(req, res) {
  try {
    const [rows] = await req.db.query(
      `SELECT id, paciente_id, numero_registro, fecha, monitor, periodo_dias, periodo_tipo,
              fecha_inicio, fecha_fin, glucosa_promedio, gmi, cv, tiempo_activo, escaneos_dia,
              tir, tar, tar_muy_alto, tar_alto, tbr, tbr_bajo, tbr_muy_bajo, gri,
              eventos_hipoglucemia, duracion_hipoglucemia, clasificacion, archivo_pdf,
              desv_std, comentarios, extras, creado_en
       FROM escaneo_mcg WHERE paciente_id = ?
       ORDER BY fecha DESC, id DESC`,
      [req.params.pacienteId]
    );
    res.json(rows.map((r) => {
      let extras = [];
      try { extras = r.extras ? JSON.parse(r.extras) : []; } catch { /* extras ilegibles: se ignoran */ }
      return { ...r, extras };
    }));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener escaneos" });
  }
}

/** Monitores reconocidos, para el select de tipo manual. */
export function listarMonitores(_req, res) {
  res.json(MONITORES.map(({ clave, nombre }) => ({ clave, nombre })));
}

/** Elimina un escaneo. */
export async function deleteEscaneo(req, res) {
  try {
    await req.db.query("DELETE FROM escaneo_mcg WHERE id = ?", [req.params.id]);
    res.json({ deleted: 1 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al eliminar el escaneo" });
  }
}
