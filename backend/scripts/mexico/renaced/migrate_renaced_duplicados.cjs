// migrate_renaced_duplicados.cjs
// Último paso de la importación: pasa los datos clínicos de cada registro duplicado al paciente
// que se conserva (ver migrate_plan_pacientes.cjs). Debe correr antes de asignar folios.

const mysql = require("mysql2/promise");
require("dotenv").config({ path: require("path").join(__dirname, "..", "..", "..", ".env") });
const { planear } = require("./migrate_plan_pacientes.cjs");

const CFG_ORIGEN = { ...require("./migrate_origen.cjs") };
const CFG_DESTINO = {
  host: process.env.DB_HOST, port: process.env.DB_PORT,
  user: process.env.DB_USER, password: process.env.DB_PASSWORD,
  database: process.env.RENACED_MX_DB_NAME || "renaced_mexico",
};

// El historial de estatus del duplicado no se mueve: cambiaría el estatus del que se conserva.
const NO_MOVER = new Set(["paciente", "paciente_cambio_estatus", "auditoria", "_folios_respaldo"]);
// Un solo registro por paciente: solo se mueve si el que se conserva no tiene.
const UNICAS = new Set(["diagnostico"]);

async function migrar() {
  const o = await mysql.createConnection(CFG_ORIGEN);
  const d = await mysql.createConnection(CFG_DESTINO);

  const [pacientes] = await o.query("SELECT * FROM paciente");
  const [cambios] = await o.query("SELECT * FROM paciente_cambio_estatus");
  const { descartados } = planear(pacientes, cambios);

  const [tablas] = await d.query(
    `SELECT c.TABLE_NAME n FROM information_schema.COLUMNS c
       JOIN information_schema.TABLES t ON t.TABLE_SCHEMA = c.TABLE_SCHEMA AND t.TABLE_NAME = c.TABLE_NAME
      WHERE c.TABLE_SCHEMA = ? AND c.COLUMN_NAME = 'paciente_id' AND t.TABLE_TYPE = 'BASE TABLE'`,
    [CFG_DESTINO.database]
  );
  const [[{ hayFolios }]] = await d.query(
    "SELECT COUNT(*) hayFolios FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = '_folios_respaldo'",
    [CFG_DESTINO.database]
  );

  let unidos = 0, sinDestino = 0, filas = 0;
  for (const [viejo, nuevo] of descartados) {
    // Un duplicado que haya quedado de una importación anterior deja de contar como paciente
    await d.query("DELETE FROM paciente WHERE id = ?", [viejo]);
    if (!nuevo) { sinDestino++; continue; }
    for (const { n } of tablas) {
      if (NO_MOVER.has(n)) continue;
      if (UNICAS.has(n)) {
        const [[{ c }]] = await d.query(`SELECT COUNT(*) c FROM \`${n}\` WHERE paciente_id = ?`, [nuevo]);
        if (c) continue;
      }
      const [r] = await d.query(`UPDATE IGNORE \`${n}\` SET paciente_id = ? WHERE paciente_id = ?`, [nuevo, viejo]);
      filas += r.affectedRows;
    }
    // Si el paciente conservado no tenía folio, hereda el del duplicado
    if (hayFolios) await d.query("UPDATE IGNORE _folios_respaldo SET paciente_id = ? WHERE paciente_id = ?", [nuevo, viejo]);
    unidos++;
  }

  console.log(`   ✅ ${unidos} duplicados unidos (${filas} registros clínicos movidos)`);
  console.log(`   ℹ️  ${sinDestino} marcados como duplicado sin otro registro equivalente: no cuentan como pacientes`);

  await o.end();
  await d.end();
}

migrar().catch((e) => { console.error("❌ Error fatal:", e.message); process.exit(1); });
