// migrate_nombres_mayusculas.cjs
// Pasa a MAYÚSCULAS nombre, ap_pat y ap_mat de los pacientes que estén en minúsculas o mezclados,
// y quita espacios sobrantes. Conserva acentos y Ñ.
//   node scripts/mexico/renaced/migrate_nombres_mayusculas.cjs            → solo simula (muestra cuántos y ejemplos)
//   node scripts/mexico/renaced/migrate_nombres_mayusculas.cjs --aplicar  → escribe
const path = require("path");
const mysql = require("mysql2/promise");
require("dotenv").config({ path: path.join(__dirname, "..", "..", "..", ".env") });

const APLICAR = process.argv.includes("--aplicar");
const norm = (v) => (v == null ? v : String(v).replace(/\s+/g, " ").trim().toLocaleUpperCase("es-MX"));

(async () => {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST, port: process.env.DB_PORT, user: process.env.DB_USER,
    password: process.env.DB_PASSWORD, database: process.env.RENACED_MX_DB_NAME || "renaced_mexico", connectTimeout: 20000,
  });
  console.log(`\n${APLICAR ? "⚙️  APLICANDO" : "🔎 SIMULACIÓN (usa --aplicar para escribir)"} → ${db.config.database}\n`);
  const [pac] = await db.query("SELECT id, nombre, ap_pat, ap_mat FROM paciente");
  const cambios = pac.map((p) => ({ id: p.id, antes: p, nombre: norm(p.nombre), ap_pat: norm(p.ap_pat), ap_mat: norm(p.ap_mat) }))
    .filter((c) => c.nombre !== c.antes.nombre || c.ap_pat !== c.antes.ap_pat || c.ap_mat !== c.antes.ap_mat);
  console.log(`Pacientes: ${pac.length} · por corregir: ${cambios.length}`);
  for (const c of cambios.slice(0, 15)) {
    console.log(`   #${c.id}  ${[c.antes.nombre, c.antes.ap_pat, c.antes.ap_mat].join(" | ")}  →  ${[c.nombre, c.ap_pat, c.ap_mat].join(" | ")}`);
  }
  if (cambios.length > 15) console.log(`   … y ${cambios.length - 15} más`);
  if (APLICAR && cambios.length) {
    for (const c of cambios) await db.query("UPDATE paciente SET nombre = ?, ap_pat = ?, ap_mat = ? WHERE id = ?", [c.nombre, c.ap_pat, c.ap_mat, c.id]);
    console.log(`\n✅ Pacientes actualizados: ${cambios.length}\n`);
  } else if (!APLICAR) console.log("\nNo se escribió nada. Revisa y corre con --aplicar.\n");
  await db.end();
})().catch((e) => { console.error("❌", e); process.exit(1); });
