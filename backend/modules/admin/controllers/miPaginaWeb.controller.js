// "Página web" del país: la editan el administrador de cada país y el Super Admin.
// La activación (publicar/ocultar) sigue siendo solo del Super Admin.
//   · Honduras: usuario con rol admin.
//   · RENACED (México y países nuevos): Administrador del país (perfil 1 con gestión de cuentas).
//   · Super Admin: cualquier país (?pais=codigo, o el país al que entró).
import multer from "multer";
import path from "path";
import fs from "fs";
import pool from "../../../shared/config/db.master.js";
import { UPLOADS_PATH } from "../../../shared/paths.js";
import { asegurarTabla, parseContenido, invalidarCachePaginas } from "../services/paginasWeb.js";
import { plantillaContenido, fusionar, limpiarContenido, rutaPagina, sistemaDe, loginDe } from "../../../shared/utils/paginaWeb.js";

// País que edita el usuario, o null si no tiene permiso.
function codigoDe(req) {
  const u = req.usuario || {};
  const pedido = String(req.query?.pais || "").toLowerCase();
  if (u.rol === "SUPER_ADMIN") return /^[a-z]{2,10}$/.test(pedido) ? pedido : null;
  if (u.super_admin) return u.tenant || null;
  if (u.tipo === "evolucion") return u.rol === "admin" ? "hn" : null;
  if (u.tipo === "renaced") return u.perfil_id === 1 && u.gestiona_cuentas && u.tenant ? u.tenant : null;
  return null;
}

export function puedeEditarPagina(req, res, next) {
  const codigo = codigoDe(req);
  if (!codigo) return res.status(403).json({ error: "No tienes permiso para editar la página web" });
  req.paginaCodigo = codigo;
  next();
}

async function tenant(codigo) {
  const [[t]] = await pool.query(`SELECT nombre, codigo FROM tenants WHERE codigo = ?`, [codigo]);
  return t;
}

export const obtenerMiPagina = async (req, res) => {
  try {
    await asegurarTabla();
    const t = await tenant(req.paginaCodigo);
    if (!t) return res.status(404).json({ error: "País no encontrado" });
    const [[p]] = await pool.query(`SELECT activa, contenido FROM paginas_web WHERE tenant_codigo = ?`, [t.codigo]);
    res.json({
      codigo: t.codigo, pais: t.nombre, ruta: rutaPagina(t), sistema: sistemaDe(t.codigo), login: loginDe(t.codigo),
      creada: !!p, activa: !!p?.activa,
      contenido: fusionar(plantillaContenido(t), p ? parseContenido(p.contenido) : null),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener la página" });
  }
};

export const guardarMiPagina = async (req, res) => {
  try {
    await asegurarTabla();
    const t = await tenant(req.paginaCodigo);
    if (!t) return res.status(404).json({ error: "País no encontrado" });
    const contenido = JSON.stringify(limpiarContenido(req.body?.contenido));
    // Si aún no existe se crea inactiva: el Super Admin decide cuándo publicarla.
    await pool.query(
      `INSERT INTO paginas_web (tenant_codigo, activa, contenido) VALUES (?, 0, ?)
       ON DUPLICATE KEY UPDATE contenido = VALUES(contenido)`,
      [t.codigo, contenido]
    );
    invalidarCachePaginas();
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al guardar la página" });
  }
};

// Imágenes del carrusel de la portada: uploads/pagina_web (carpeta pública y persistente).
const destino = path.join(UPLOADS_PATH, "pagina_web");
fs.mkdirSync(destino, { recursive: true });
const EXT = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
const subida = multer({
  storage: multer.diskStorage({
    destination: destino,
    filename: (req, file, cb) => cb(null, `${req.paginaCodigo}-${Date.now()}-${Math.round(Math.random() * 1e6)}${EXT[file.mimetype]}`),
  }),
  fileFilter: (_req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new Error("Solo se permiten imágenes JPG, PNG o WEBP"))),
  limits: { fileSize: 8 * 1024 * 1024 },
});

export const subirImagen = (req, res) => {
  subida.single("imagen")(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: "Falta la imagen" });
    res.json({ url: `/uploads/pagina_web/${req.file.filename}` });
  });
};
