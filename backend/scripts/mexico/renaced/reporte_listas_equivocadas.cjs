// reporte_listas_equivocadas.cjs  (SOLO LECTURA: no modifica nada)
// Antes de la versión 1.42.0 las listas de Terapia, Insulina (Glargina U300 / FiAsp), Institución y
// Dispositivo no coincidían con los catálogos. Este reporte lista lo capturado en la app nueva que
// pudo guardarse mal. Lo importado del sistema anterior no lleva `consulta_id` ni `usuario_id`.
//
//   node scripts/mexico/renaced/reporte_listas_equivocadas.cjs
// Si hay registros, además crea reporte_listas_equivocadas.csv (tiene datos de pacientes: no subirlo a git).
// Límite: un tratamiento agregado desde la ficha ("Nuevo tratamiento") no guarda usuario; se detecta
// solo si su fecha de captura es posterior al último registro importado.

const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
require("dotenv").config({ path: path.join(__dirname, "..", "..", "..", ".env") });

const CONSULTAS = [
  ["Tratamiento de una consulta o PDF", `
    SELECT p.expediente, t.paciente_id, t.fecha_captura, t.usuario_id,
           CONCAT_WS(' | ',
             CONCAT('terapia guardada: ', ct.descripcion),
             IF(t.dispositivo_id = 4, 'dispositivo: se eligió «Otro»', NULL),
             (SELECT CONCAT('insulina ', GROUP_CONCAT(d.insulina_id), ' (era Glargina U300 o FiAsp)')
                FROM tratamiento_insulina_detalle d WHERE d.tratamiento_id = t.id AND d.insulina_id IN (14, 15))
           ) AS revisar
      FROM tratamiento t
      JOIN paciente p ON p.id = t.paciente_id
      LEFT JOIN cat_terapia ct ON ct.id = t.terapia_id
     WHERE t.consulta_id IS NOT NULL`],
  ["Diagnóstico guardado en la app", `
    SELECT p.expediente, d.paciente_id, d.fecha_captura, d.usuario_id,
           CONCAT_WS(' | ',
             CONCAT('terapia guardada: ', ct.descripcion),
             CONCAT('institución guardada: ', ci.siglas),
             IF(d.dispositivo_id = 4, 'dispositivo: se eligió «Otro»', NULL)) AS revisar
      FROM diagnostico d
      JOIN paciente p ON p.id = d.paciente_id
      LEFT JOIN cat_terapia ct ON ct.id = d.terapia_id
      LEFT JOIN cat_institucion_ss ci ON ci.id = d.institucion_id
     WHERE d.usuario_id IS NOT NULL
       AND (d.terapia_id IS NOT NULL OR d.institucion_id IS NOT NULL OR d.dispositivo_id = 4)`],
  ["Tratamiento posterior a la última importación (ficha del paciente)", `
    SELECT p.expediente, t.paciente_id, t.fecha_captura, t.usuario_id, 'terapia y dispositivo' AS revisar
      FROM tratamiento t
      JOIN paciente p ON p.id = t.paciente_id
     WHERE t.consulta_id IS NULL
       AND t.fecha_captura > (SELECT MAX(fecha_captura) + INTERVAL 1 HOUR FROM consulta WHERE usuario_id IS NULL)`],
];

const celda = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

(async () => {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST, port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER, password: process.env.DB_PASSWORD,
    database: process.env.RENACED_MX_DB_NAME || "renaced_mexico", dateStrings: true,
  });
  await db.query("SET SESSION TRANSACTION READ ONLY");
  console.log(`Servidor: ${process.env.DB_HOST}`);
  const filas = [];
  for (const [origen, sql] of CONSULTAS) {
    const [r] = await db.query(sql);
    console.log(`${origen}: ${r.length}`);
    filas.push(...r.map((x) => [origen, x.expediente, x.paciente_id, x.fecha_captura, x.usuario_id, x.revisar]));
  }
  await db.end();
  if (!filas.length) return console.log("No hay registros que revisar.");
  const encabezado = ["origen", "expediente", "paciente_id", "fecha_captura", "usuario_id", "revisar"];
  fs.writeFileSync("reporte_listas_equivocadas.csv", "﻿" + [encabezado, ...filas].map((f) => f.map(celda).join(",")).join("\r\n"));
  console.log(`Reporte creado: reporte_listas_equivocadas.csv (${filas.length} filas)`);
})().catch((e) => { console.error("Error:", e.message); process.exit(1); });
