// Borradores de consulta: cada usuario ve y modifica solo los suyos.
import { asegurarEsquema } from "../utils/asegurarEsquema.js";
import { unidadPermitida } from "../middlewares/scopeClinica.js";

const usuarioId = (req) => req.usuario?.id || 0;

const manejar = (mensaje, fn) => async (req, res) => {
  try {
    await asegurarEsquema(req.db, req.usuario?.db_name || "mx");
    await fn(req, res);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: mensaje });
  }
};

export const getBorrador = manejar("No se pudo leer el borrador", async (req, res) => {
  const [[b]] = await req.db.query("SELECT datos, actualizado_en FROM consulta_borrador WHERE paciente_id = ? AND usuario_id = ?", [req.params.paciente_id, usuarioId(req)]);
  res.json(b ? { datos: JSON.parse(b.datos), actualizado_en: b.actualizado_en } : null);
});

export const guardarBorrador = manejar("No se pudo guardar el borrador", async (req, res) => {
  const { datos } = req.body || {};
  if (!datos || typeof datos !== "object") return res.status(400).json({ error: "El borrador viene vacío" });
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(datos.fecha || "") ? datos.fecha : null;
  await req.db.query(
    `INSERT INTO consulta_borrador (paciente_id, usuario_id, fecha, datos) VALUES (?,?,?,?)
     ON DUPLICATE KEY UPDATE fecha = VALUES(fecha), datos = VALUES(datos), actualizado_en = CURRENT_TIMESTAMP`,
    [req.params.paciente_id, usuarioId(req), fecha, JSON.stringify(datos)]
  );
  res.json({ ok: true });
});

export const borrarBorrador = manejar("No se pudo descartar el borrador", async (req, res) => {
  await req.db.query("DELETE FROM consulta_borrador WHERE paciente_id = ? AND usuario_id = ?", [req.params.paciente_id, usuarioId(req)]);
  res.json({ ok: true });
});

/** Mis consultas sin terminar (para la pantalla de Consultas y el botón "+"). */
export const misBorradores = manejar("No se pudieron leer los borradores", async (req, res) => {
  const [rows] = await req.db.query(
    `SELECT b.paciente_id, b.fecha, b.actualizado_en, p.nombre, p.ap_pat, p.ap_mat, p.unidad_servicio_id
       FROM consulta_borrador b JOIN paciente p ON p.id = b.paciente_id
      WHERE b.usuario_id = ? ORDER BY b.actualizado_en DESC`, [usuarioId(req)]);
  res.json(rows.filter((r) => !req.alcance.anonimo && unidadPermitida(req.alcance, r.unidad_servicio_id))
    .map(({ unidad_servicio_id, nombre, ap_pat, ap_mat, ...r }) => ({ ...r, nombre: [nombre, ap_pat, ap_mat].filter(Boolean).join(" ") })));
});
