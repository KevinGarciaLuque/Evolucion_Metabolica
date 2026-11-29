// migrate_cuentas_consulta.cjs
// Migra las cuentas de nivel NACIONAL y ESTATAL del sistema PHP viejo (cuentausuario) a renaced_mexico.
//   node scripts/mexico/renaced/migrate_cuentas_consulta.cjs            → solo simula
//   node scripts/mexico/renaced/migrate_cuentas_consulta.cjs --aplicar  → escribe
//
// Equivalencias (mismos alcances que el sistema anterior):
//   perfil viejo 4 NACIONAL → perfil nuevo 7 "Consulta nacional" (todo el país, solo lectura, sin identidad del paciente)
//   perfil viejo 5 ESTATAL  → perfil nuevo 8 "Consulta estatal"  (solo su estado, solo lectura, sin identidad del paciente)
//   perfil viejo 0 root     → no se migra (en el sistema nuevo lo cubre el Super Admin)
// El estado de una cuenta estatal sale de su establecimiento (unidad_servicio_recurso_humano → establecimiento_salud.estado_cve).
// Se conserva la contraseña: el hash SHA1 viejo queda en password_hash y el login lo convierte a bcrypt en el primer ingreso.
// Las cuentas de nivel Unidad Médica (6) las migra migrate_cuentas_antiguas.cjs.

const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
require("dotenv").config({ path: path.join(__dirname, "..", "..", "..", ".env") });

const APLICAR = process.argv.includes("--aplicar");
const DUMP = process.env.DUMP_PHP || path.join(__dirname, "..", "..", "..", "RENACED PHP", "renaced1.sql");

const NACIONAL = 7, ESTATAL = 8;
const NOMBRE = { [NACIONAL]: "Consulta nacional", [ESTATAL]: "Consulta estatal" };

// ── Lectura de INSERTs del dump (misma lógica que migrate_cuentas_antiguas.cjs) ──
function filas(sql, tabla) {
  const i = sql.indexOf("INSERT INTO `" + tabla + "`");
  if (i < 0) return [];
  const j = sql.indexOf(";\n", i);
  const body = sql.slice(sql.indexOf("VALUES", i) + 6, j);
  const res = []; let cur = [], tok = "", inq = false, depth = 0, quoted = false;
  for (let k = 0; k < body.length; k++) {
    const c = body[k];
    if (inq) {
      if (c === "\\") { const n = body[++k]; tok += n === "n" ? "\n" : n === "r" ? "\r" : n; continue; }
      if (c === "'") { if (body[k + 1] === "'") { tok += "'"; k++; continue; } inq = false; quoted = true; continue; }
      tok += c; continue;
    }
    if (c === "'") { inq = true; tok = ""; continue; }
    if (c === "(" && !depth) { depth = 1; cur = []; tok = ""; quoted = false; continue; }
    if ((c === "," || c === ")") && depth) {
      const t = tok.trim();
      cur.push(quoted ? tok : (t === "NULL" || t === "" ? null : t));
      tok = ""; quoted = false;
      if (c === ")") { res.push(cur); depth = 0; }
      continue;
    }
    tok += c;
  }
  return res;
}

async function main() {
  const sql = fs.readFileSync(DUMP, "utf8");
  const cuentas = filas(sql, "cuentausuario").map((r) => ({
    cve: +r[0], usuario: r[1], hash: r[2], descripcion: r[3], activo: r[5] === "1",
    perfilViejo: +r[6], curp: r[7], unidadRecurso: r[10],
  })).filter((c) => c.perfilViejo === 4 || c.perfilViejo === 5);
  // unidad_recurso_cve → establecimiento; establecimiento → estado
  const estPorRecurso = Object.fromEntries(filas(sql, "unidad_servicio_recurso_humano").map((r) => [r[0], r[3]]));
  const estadoPorEst = Object.fromEntries(filas(sql, "establecimiento_salud").map((r) => [r[0], r[10]]));
  const rh = Object.fromEntries(filas(sql, "recurso_humano").map((r) => [r[0], { nombre: r[1], pat: r[2], mat: r[3], email: r[9] }]));

  const db = await mysql.createConnection({
    host: process.env.DB_HOST, port: process.env.DB_PORT, user: process.env.DB_USER,
    password: process.env.DB_PASSWORD, database: process.env.RENACED_MX_DB_NAME || "renaced_mexico",
    connectTimeout: 20000,
  });
  console.log(`\n${APLICAR ? "⚙️  APLICANDO" : "🔎 SIMULACIÓN (usa --aplicar para escribir)"} → ${db.config.database}@${db.config.host}\n`);

  // Columna y perfiles (igual que asegurarEsquema.js; por si el servidor aún no los creó)
  const [cols] = await db.query("SELECT COLUMN_NAME c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuario' AND COLUMN_NAME = 'estado_cve'");
  const [exist] = await db.query("SELECT username, email FROM usuario");
  const ocupados = new Set(exist.flatMap((u) => [u.username, u.email]).filter(Boolean).map((x) => x.toLowerCase()));

  const lista = [], omitidas = [];
  for (const c of cuentas) {
    const perfil = c.perfilViejo === 4 ? NACIONAL : ESTATAL;
    if (ocupados.has(c.usuario.trim().toLowerCase())) { omitidas.push([c.usuario, "el usuario ya existe en el sistema nuevo"]); continue; }
    const r = rh[c.curp] || {};
    const est = estPorRecurso[c.unidadRecurso];
    const estado = perfil === ESTATAL ? (estadoPorEst[est] || null) : null;
    if (perfil === ESTATAL && !estado) { omitidas.push([c.usuario, "cuenta estatal sin estado identificable"]); continue; }
    const nombre = c.descripcion?.trim() || [r.nombre, r.pat, r.mat].filter(Boolean).join(" ") || c.usuario;
    lista.push({ ...c, perfil, estado, nombre, email: (r.email || "").trim() || null });
  }

  console.log("Cuentas a migrar:", lista.length);
  for (const c of lista) {
    console.log(`   ${NOMBRE[c.perfil].padEnd(17)} ${c.usuario.trim().padEnd(16)} ${c.estado ? "estado " + c.estado + "  " : ""}${c.activo ? "" : "[inactiva]  "}${c.nombre}`);
  }
  console.log("\nOmitidas:", omitidas.length);
  for (const [u, m] of omitidas) console.log("   -", u.trim(), "→", m);

  if (!APLICAR) { console.log("\nNo se escribió nada. Revisa y corre con --aplicar.\n"); return db.end(); }

  if (!cols.length) await db.query("ALTER TABLE usuario ADD COLUMN estado_cve VARCHAR(2) DEFAULT NULL");
  await db.query("INSERT INTO perfil (id, nombre, nivel) VALUES (7, 'Consulta nacional', 3) ON DUPLICATE KEY UPDATE nombre = VALUES(nombre)");
  await db.query("INSERT INTO perfil (id, nombre, nivel) VALUES (8, 'Consulta estatal', 3) ON DUPLICATE KEY UPDATE nombre = VALUES(nombre)");

  let creadas = 0;
  for (const c of lista) {
    const r = await db.query(
      `INSERT IGNORE INTO usuario (username, password_hash, nombre_completo, email, perfil_id, unidad_servicio_id, estado_cve, activo)
       VALUES (?, ?, ?, ?, ?, NULL, ?, ?)`,
      [c.usuario.trim(), c.hash.trim(), c.nombre.trim(), c.email, c.perfil, c.estado, c.activo ? 1 : 0]
    );
    creadas += r[0].affectedRows;
  }
  console.log(`\n✅ Usuarios creados: ${creadas}\n`);
  await db.end();
}

main().catch((e) => { console.error("❌", e); process.exit(1); });
