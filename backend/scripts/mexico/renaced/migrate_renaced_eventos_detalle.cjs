// migrate_renaced_eventos_detalle.cjs
// Recupera del sistema anterior los datos de "Eventos" que no se habían importado:
//   · manifestaciones de la hipoglucemia severa (convulsiones, coma, pérdida del conocimiento)
//   · número de eventos por semana (hipoglucemia leve) y días de hospitalización
//   · las respuestas Sí / No / Se desconoce, incluida la disponibilidad de glucagón
// Solo COMPLETA lo que está vacío y agrega respuestas que faltan: no borra ni duplica nada,
// así que se puede repetir. Las columnas nuevas las crea antes asegurarEsquema().

const mysql = require("mysql2/promise");
require("dotenv").config({ path: require("path").join(__dirname, "..", "..", "..", ".env") });
const { planear } = require("./migrate_plan_pacientes.cjs");

const CFG_ORIGEN = { ...require("./migrate_origen.cjs") };
const CFG_DESTINO = {
  host: process.env.DB_HOST, port: process.env.DB_PORT,
  user: process.env.DB_USER, password: process.env.DB_PASSWORD,
  database: process.env.RENACED_MX_DB_NAME || "renaced_mexico",
};

const respuesta = (v) => (["SI", "NO", "SD"].includes(v) ? v : null);
// Las fechas llegan como texto "AAAA-MM-DD ..."; las 0000-00-00 no son fechas
const fecha = (v) => {
  const s = v ? String(v).slice(0, 10) : "";
  return /^[1-9]\d{3}-\d{2}-\d{2}$/.test(s) ? s : null;
};

async function migrar() {
  const o = await mysql.createConnection({ ...CFG_ORIGEN, dateStrings: true });
  const o2 = await mysql.createConnection(CFG_ORIGEN); // mismo formato que usa planear() en los demás pasos
  const d = await mysql.createConnection(CFG_DESTINO);
  await o.query("SET time_zone='+00:00'"); // igual que el paso de Eventos: la fecha de captura debe coincidir

  const [pacientes] = await o2.query("SELECT * FROM paciente");
  const [cambios] = await o2.query("SELECT * FROM paciente_cambio_estatus");
  const { descartados } = planear(pacientes, cambios);
  const [destino] = await d.query("SELECT id FROM paciente");
  const validos = new Set(destino.map((r) => Number(r.id)));
  // Si el paciente ya se unió con su duplicado, los datos están en el que se conservó
  const pacienteDe = (cve) => (validos.has(cve) ? cve : validos.has(Number(descartados.get(cve))) ? Number(descartados.get(cve)) : null);

  const [rows] = await o.query("SELECT * FROM evento ORDER BY evento_cve");

  let respuestas = 0, manifestaciones = 0, semana = 0, dias = 0, sinPaciente = 0, severasSinEvento = 0;

  // Completa solo las columnas vacías de un evento ya importado
  const completar = async (pid, tipo, dia, valores) => {
    const cols = Object.keys(valores).filter((c) => valores[c] !== null);
    if (!cols.length || !dia) return 0;
    const [r] = await d.query(
      `UPDATE evento SET ${cols.map((c) => `${c} = COALESCE(${c}, ?)`).join(", ")}
        WHERE paciente_id = ? AND tipo = ? AND fecha = ?`,
      [...cols.map((c) => valores[c]), pid, tipo, dia]
    );
    return r.changedRows;
  };

  for (const ev of rows) {
    const pid = pacienteDe(Number(ev.paciente_cve));
    if (!pid) { sinPaciente++; continue; }
    const captura = fecha(ev.evento_fecha_captura);

    const r = {
      hipo_leve: respuesta(ev.evento_hipo_leve),
      hipo_nivel1: respuesta(ev.evento_hipo_5470),
      hipo_nivel2: respuesta(ev.evento_hipo_m54),
      hipo_inadvertida: respuesta(ev.evento_hipo_inad),
      hipo_severa: respuesta(ev.evento_hipo_severa),
      glucagon_disp: respuesta(ev.evento_glucagon_disp),
      glucagon_uso: respuesta(ev.evento_glucagon_uso),
      cetoacidosis: respuesta(ev.evento_cetoacidosis),
      hospitalizacion: respuesta(ev.evento_hospitalizacion),
    };
    if (captura && Object.values(r).some(Boolean)) {
      const cols = ["paciente_id", "fecha", "origen_cve", ...Object.keys(r)];
      const [ins] = await d.query(
        `INSERT IGNORE INTO evento_cuestionario (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`,
        [pid, captura, ev.evento_cve, ...Object.values(r)]
      );
      respuestas += ins.affectedRows;
    }

    const manif = {
      convulsiones: respuesta(ev.evento_convulsiones),
      coma: respuesta(ev.evento_coma),
      perdida_conocimiento: respuesta(ev.evento_perd_conocimiento),
    };
    if (r.hipo_severa === "SI" && Object.values(manif).some(Boolean)) {
      const n = await completar(pid, "HIPOGLUCEMIA_SEVERA", fecha(ev.evento_fecha_hipo_severa), manif);
      manifestaciones += n;
      if (!fecha(ev.evento_fecha_hipo_severa)) severasSinEvento++;
    }
    if (r.hipo_leve === "SI" && ev.evento_num_hipo_leve != null) {
      semana += await completar(pid, "HIPOGLUCEMIA_LEVE", captura, { eventos_semana: ev.evento_num_hipo_leve });
    }
    if (r.hospitalizacion === "SI" && ev.evento_dias_hospitalizacion != null) {
      dias += await completar(pid, "HOSPITALIZACION", fecha(ev.evento_fecha_hospitalizacion),
        { dias_hospitalizacion: ev.evento_dias_hospitalizacion });
    }
  }

  console.log(`   ✅ ${respuestas} registros de respuestas agregados (${rows.length} en el sistema anterior)`);
  console.log(`   ✅ ${manifestaciones} hipoglucemias severas con sus manifestaciones`);
  console.log(`   ✅ ${semana} con eventos por semana · ${dias} hospitalizaciones con sus días`);
  if (severasSinEvento) console.log(`   ℹ️  ${severasSinEvento} severas con manifestaciones no tienen fecha y no se pudieron ligar`);
  if (sinPaciente) console.log(`   ℹ️  ${sinPaciente} registros son de pacientes que no están en la base`);

  await o.end();
  await o2.end();
  await d.end();
}

migrar().catch((e) => { console.error("❌ Error fatal:", e.message); process.exit(1); });
