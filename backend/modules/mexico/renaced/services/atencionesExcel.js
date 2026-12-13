import ExcelJS from "exceljs";

// Reporte de atenciones por periodo y clínica, en una sola hoja: una fila por consulta.
// En lo importado del sistema anterior muchos días con laboratorio, evaluación o educación no tienen
// consulta: esos días también cuentan como una fila. La clínica es la del paciente.

const BLOQUE = 1000;
const MAX_FILAS = 1_048_000; // límite de Excel por hoja

// Registros que, sin consulta ese día, forman por sí solos una atención: [tabla, columna de fecha]
const SIN_CONSULTA = [["laboratorio", "fecha_muestra"], ["evaluacion", "fecha_evaluacion"], ["educacion", "fecha"]];

/** Claves de las atenciones del periodo: { paciente_id, fecha, consulta_id }, ordenadas por fecha. */
export async function buscarAtenciones(db, { desde, hasta, unidadId }) {
  const clinica = unidadId ? "AND p.unidad_servicio_id IN (?)" : "";
  const rango = unidadId ? [desde, hasta, unidadId] : [desde, hasta];

  const partes = [
    `SELECT c.paciente_id, c.fecha_consulta AS fecha, c.id AS consulta_id
       FROM consulta c JOIN paciente p ON p.id = c.paciente_id
      WHERE c.fecha_consulta BETWEEN ? AND ? ${clinica}`,
    ...SIN_CONSULTA.map(([tabla, f]) =>
      `SELECT x.paciente_id, x.${f} AS fecha, NULL AS consulta_id
         FROM ${tabla} x JOIN paciente p ON p.id = x.paciente_id
        WHERE x.${f} BETWEEN ? AND ? ${clinica}
          AND NOT EXISTS (SELECT 1 FROM consulta c WHERE c.id = x.consulta_id)
          AND NOT EXISTS (SELECT 1 FROM consulta c WHERE c.paciente_id = x.paciente_id AND c.fecha_consulta = x.${f})`),
  ];
  // UNION (no ALL): varios registros del mismo paciente y día son una sola fila
  const [rows] = await db.query(
    `${partes.join("\n UNION \n")}\n ORDER BY fecha, paciente_id, consulta_id`,
    partes.flatMap(() => rango)
  );
  return rows;
}

const vacio = (v) => v === null || v === undefined || v === "";
const num = (v) => (vacio(v) ? "" : Number.isNaN(Number(v)) ? v : Number(v));
const dia = (v) => (!v ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));
const edadEn = (nacimiento, fecha) => {
  const n = dia(nacimiento), f = dia(fecha);
  if (!n || !f) return "";
  return Number(f.slice(0, 4)) - Number(n.slice(0, 4)) - (f.slice(5) < n.slice(5) ? 1 : 0);
};

/** Registros de una tabla para los pacientes del bloque, agrupados por atención (paciente + fecha). */
async function porAtencion(db, sql, ids, desde, hasta) {
  const [rows] = await db.query(sql, [ids, desde, hasta]);
  const m = new Map();
  for (const r of rows) {
    const k = `${r.paciente_id}|${dia(r.fecha_atencion)}`;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(r);
  }
  return m;
}

// La fecha de la atención es la de la consulta ligada; si no hay, la propia del registro.
const porFecha = (tabla, fechaPropia, extraSelect = "", joins = "") =>
  `SELECT x.*, COALESCE(c.fecha_consulta, x.${fechaPropia}) AS fecha_atencion ${extraSelect}
     FROM ${tabla} x LEFT JOIN consulta c ON c.id = x.consulta_id ${joins}
    WHERE x.paciente_id IN (?) AND COALESCE(c.fecha_consulta, x.${fechaPropia}) BETWEEN ? AND ?
    ORDER BY x.id DESC`;

const SQL_LAB = porFecha("laboratorio", "fecha_muestra");
const SQL_EVAL = porFecha("evaluacion", "fecha_evaluacion",
  `, cr.descripcion AS retinopatia, cn.descripcion AS nefropatia, cne.descripcion AS neuropatia,
     cp.descripcion AS pie_diabetico, cc.descripcion AS enf_cardiovascular`,
  `LEFT JOIN cat_retinopatia cr ON cr.id = x.retinopatia_id
   LEFT JOIN cat_nefropatia cn ON cn.id = x.nefropatia_id
   LEFT JOIN cat_neuropatia cne ON cne.id = x.neuropatia_id
   LEFT JOIN cat_pie_diabetico cp ON cp.id = x.pie_diabetico_id
   LEFT JOIN cat_enfermedad_cardiovascular_periferica cc ON cc.id = x.enf_cardiovascular_id`);
const SQL_TRAT = porFecha("tratamiento", "fecha_inicio",
  `, ct.descripcion AS terapia, ce.descripcion AS esquema, cd.descripcion AS dispositivo,
     (SELECT GROUP_CONCAT(CONCAT(ci.nombre, IF(tid.dosis_unidades IS NULL, '', CONCAT(' ', tid.dosis_unidades, ' U'))) SEPARATOR '; ')
        FROM tratamiento_insulina_detalle tid JOIN cat_insulina ci ON ci.id = tid.insulina_id
       WHERE tid.tratamiento_id = x.id) AS insulinas`,
  `LEFT JOIN cat_terapia ct ON ct.id = x.terapia_id
   LEFT JOIN cat_esquemas_insulinas ce ON ce.id = x.esquema_insulina_id
   LEFT JOIN cat_dispositivo cd ON cd.id = x.dispositivo_id`);
const SQL_EDU = porFecha("educacion", "fecha");

// Valor más reciente no vacío entre varios registros del mismo día
const dato = (filas, col) => filas?.find((f) => !vacio(f[col]))?.[col] ?? "";
const juntar = (filas, col) => [...new Set((filas || []).map((f) => f[col]).filter((v) => !vacio(v)))].join("; ");

// [título, ancho, valor, identifica al paciente]
const COLUMNAS = [
  ["Fecha de atención", 14, (a) => a.fecha],
  ["Tipo de registro", 16, (a) => (a.consulta ? "Consulta" : "Sin consulta")],
  ["Folio RENACED", 14, (a) => a.p.folio_renaced ?? a.p.id],
  ["Expediente", 14, (a) => a.p.expediente || "", true],
  ["Apellido paterno", 18, (a) => a.p.ap_pat || "", true],
  ["Apellido materno", 18, (a) => a.p.ap_mat || "", true],
  ["Nombre(s)", 22, (a) => a.p.nombre || "", true],
  ["CURP", 21, (a) => a.p.curp || "", true],
  ["Sexo", 11, (a) => (a.p.sexo === "F" ? "Femenino" : a.p.sexo === "M" ? "Masculino" : "")],
  ["Edad en la atención", 11, (a) => edadEn(a.p.fecha_nacimiento, a.fecha)],
  ["Clínica", 34, (a) => a.p.clinica || ""],
  ["Tipo de diabetes", 18, (a) => a.p.tipo_diabetes || ""],
  ["Fecha de diagnóstico", 14, (a) => dia(a.p.fecha_diagnostico)],
  ["Médico", 28, (a) => a.consulta?.medico || ""],
  ["Peso (kg)", 10, (a) => num(a.consulta?.peso)],
  ["Talla (m)", 10, (a) => num(a.consulta?.estatura)],
  ["IMC", 9, (a) => num(a.consulta?.imc)],
  ["Cintura (cm)", 11, (a) => num(a.consulta?.cintura)],
  ["Cadera (cm)", 11, (a) => num(a.consulta?.cadera)],
  ["PA sistólica", 11, (a) => num(a.consulta?.pa_sistolica)],
  ["PA diastólica", 11, (a) => num(a.consulta?.pa_diastolica)],
  ...[
    ["HbA1c (%)", "hba1c"], ["Glucosa ayuno", "glucosa_ayuno"], ["Glucosa posprandial", "glucosa_postprandial"],
    ["Colesterol total", "colesterol_total"], ["HDL", "hdl"], ["LDL", "ldl"], ["Triglicéridos", "trigliceridos"],
    ["Creatinina", "creatinina"], ["Microalbuminuria", "microalbuminuria"], ["TSH", "tsh"],
  ].map(([t, col]) => [t, 13, (a) => num(dato(a.lab, col))]),
  ...[
    ["Retinopatía", "retinopatia"], ["Nefropatía", "nefropatia"], ["Neuropatía", "neuropatia"],
    ["Pie diabético", "pie_diabetico"], ["Enf. cardiovascular", "enf_cardiovascular"],
  ].map(([t, col]) => [t, 20, (a) => dato(a.evaluacion, col)]),
  ["Terapia", 22, (a) => dato(a.tratamiento, "terapia")],
  ["Esquema de insulina", 22, (a) => dato(a.tratamiento, "esquema")],
  ["Dispositivo", 18, (a) => dato(a.tratamiento, "dispositivo")],
  ["Insulinas", 30, (a) => dato(a.tratamiento, "insulinas")],
  ["Educación (temas)", 30, (a) => juntar(a.educacion, "tema")],
];

/** Escribe el .xlsx en streaming sobre `salida`, leyendo el detalle por bloques. */
export async function escribirAtencionesExcel(db, atenciones, { desde, hasta, anonimo = false, salida }) {
  const columnas = COLUMNAS.filter((c) => !(anonimo && c[3]));
  const wb = new ExcelJS.stream.xlsx.WorkbookWriter({ stream: salida, useStyles: true, useSharedStrings: false });
  const ws = wb.addWorksheet("Atenciones", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = columnas.map(([, width]) => ({ width }));
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columnas.length } };

  const cabecera = ws.addRow(columnas.map(([t]) => t));
  cabecera.font = { bold: true, color: { argb: "FFFFFFFF" } };
  cabecera.height = 30;
  cabecera.eachCell((c) => {
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1A4A7A" } };
    c.alignment = { vertical: "middle", wrapText: true };
  });
  cabecera.commit();

  const total = Math.min(atenciones.length, MAX_FILAS);
  for (let i = 0; i < total; i += BLOQUE) {
    const bloque = atenciones.slice(i, Math.min(i + BLOQUE, total));
    const ids = [...new Set(bloque.map((a) => a.paciente_id))];
    const consultaIds = bloque.map((a) => a.consulta_id).filter(Boolean);

    const [pacientes] = await db.query(
      `SELECT p.id, p.folio_renaced, p.expediente, p.ap_pat, p.ap_mat, p.nombre, p.curp, p.sexo, p.fecha_nacimiento,
              u.nombre AS clinica
         FROM paciente p LEFT JOIN unidad_servicio_salud u ON u.id = p.unidad_servicio_id
        WHERE p.id IN (?)`, [ids]);
    const [diagnosticos] = await db.query(
      `SELECT d.paciente_id, td.descripcion AS tipo_diabetes, d.fecha_diagnostico
         FROM diagnostico d LEFT JOIN cat_tipo_diabetes td ON td.id = d.tipo_diabetes_id
        WHERE d.paciente_id IN (?) ORDER BY d.fecha_captura ASC, d.id ASC`, [ids]);
    const [consultas] = consultaIds.length
      ? await db.query(
          `SELECT c.*, CONCAT_WS(' ', m.nombre, m.ap_pat, m.ap_mat) AS medico
             FROM consulta c LEFT JOIN medico m ON m.curp = c.medico_curp
            WHERE c.id IN (?)`, [consultaIds])
      : [[]];

    const porPaciente = new Map(pacientes.map((p) => [p.id, p]));
    for (const d of diagnosticos) Object.assign(porPaciente.get(d.paciente_id) || {}, {
      tipo_diabetes: d.tipo_diabetes, fecha_diagnostico: d.fecha_diagnostico,
    });
    const porConsulta = new Map(consultas.map((c) => [c.id, c]));

    const lab = await porAtencion(db, SQL_LAB, ids, desde, hasta);
    const evaluacion = await porAtencion(db, SQL_EVAL, ids, desde, hasta);
    const tratamiento = await porAtencion(db, SQL_TRAT, ids, desde, hasta);
    const educacion = await porAtencion(db, SQL_EDU, ids, desde, hasta);

    // Con dos consultas el mismo día, los resultados de ese día van solo en la primera fila
    const usados = new Set();
    for (const a of bloque) {
      const fecha = dia(a.fecha);
      const k = `${a.paciente_id}|${fecha}`;
      const primera = !usados.has(k);
      usados.add(k);
      const fila = {
        fecha, p: porPaciente.get(a.paciente_id) || { id: a.paciente_id }, consulta: porConsulta.get(a.consulta_id),
        lab: primera ? lab.get(k) : null, evaluacion: primera ? evaluacion.get(k) : null,
        tratamiento: primera ? tratamiento.get(k) : null, educacion: primera ? educacion.get(k) : null,
      };
      ws.addRow(columnas.map((c) => c[2](fila))).commit();
    }
  }

  ws.commit();
  await wb.commit();
}
