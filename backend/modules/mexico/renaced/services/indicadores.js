// Indicadores clínicos de RENACED México.
// Se arma una fila por paciente (BASE) y cada indicador es una condición sobre esa fila: así la cifra
// de la pantalla, la lista de pacientes y el Excel salen siempre de la misma definición.

export const PERIODOS = [3, 6, 12, 24, 0]; // meses; 0 = todo el historial

export const TIPOS = [
  ["tipo1", "Tipo 1"], ["tipo2", "Tipo 2"], ["lada", "LADA"], ["mody", "MODY"],
  ["pancreas", "Pancreatectomía"], ["fibrosis", "Fibrosis quística"], ["neonatal", "Neonatal"],
  ["gestacional", "Gestacional"], ["otro", "Otro"], ["sin_dx", "Sin diagnóstico"],
];

const EDADES = { "0-12": [0, 12], "13-17": [13, 17], "18-25": [18, 25], "26+": [26, 200] };

const HBA1C = [
  ["hba1c_meta", "HbA1c menor a 7%", "b.hba1c < 7"],
  ["hba1c_medio", "HbA1c de 7% a 9%", "b.hba1c >= 7 AND b.hba1c <= 9"],
  ["hba1c_alto", "HbA1c mayor a 9%", "b.hba1c > 9"],
  ["hba1c_sin", "Sin HbA1c", "b.hba1c IS NULL"],
];

// Las condiciones de "seguimiento" solo aplican a pacientes activos
const activo = (cond) => `b.estatus_id = 1 AND (${cond})`;

export const SECCIONES = [
  { id: "tir", indicadores: [
    ["tir_meta", "Tiempo en rango 70% o más", "b.tir >= 70"],
    ["tir_medio", "Tiempo en rango de 50% a 69%", "b.tir >= 50 AND b.tir < 70"],
    ["tir_bajo", "Tiempo en rango menor a 50%", "b.tir < 50"],
    ["tir_sin", "Sin dato de sensor", "b.tir IS NULL"],
  ] },
  { id: "tratamiento", indicadores: [
    ["disp_micro", "Microinfusora", "b.dispositivo_id = 3"],
    ["disp_pluma", "Pluma", "b.dispositivo_id = 2"],
    ["disp_jeringa", "Jeringa", "b.dispositivo_id = 1"],
    ["disp_sin", "Sin dispositivo registrado", "b.dispositivo_id IS NULL OR b.dispositivo_id NOT IN (1,2,3)"],
    ["sensor", "Usa sensor de glucosa", "b.sensor = 1"],
    ["no_insulinico", "Medicamento no insulínico activo", "b.no_insulinico = 1"],
  ] },
  { id: "complicaciones", indicadores: [
    ["retinopatia", "Retinopatía", "b.retinopatia = 1"],
    ["nefropatia", "Nefropatía", "b.nefropatia = 1"],
    ["neuropatia", "Neuropatía", "b.neuropatia = 1"],
    ["pie", "Pie diabético", "b.pie = 1"],
    ["cardiovascular", "Enfermedad cardiovascular o vascular", "b.cardiovascular = 1"],
  ] },
  { id: "agudos", indicadores: [
    ["cetoacidosis", "Con cetoacidosis", "b.cetoacidosis = 1"],
    ["hipo_severa", "Con hipoglucemia severa", "b.hipo_severa = 1"],
    ["hospitalizacion", "Con hospitalización", "b.hospitalizacion = 1"],
  ] },
  { id: "seguimiento", indicadores: [
    ["sin_consulta", "Sin consulta en 6 meses", activo("b.consulta_6m = 0")],
    ["sin_hba1c", "Sin HbA1c en 12 meses", activo("b.hba1c_12m = 0")],
    ["sin_ojos", "Sin revisión de ojos en 12 meses", activo("b.ojos_12m = 0")],
    ["sin_rinon", "Sin estudio de riñón en 12 meses", activo("b.rinon_12m = 0")],
    ["sin_pies", "Sin revisión de pies en 12 meses", activo("b.pies_12m = 0")],
    ["sin_lipidos", "Sin lípidos en 12 meses", activo("b.lipidos_12m = 0")],
  ] },
];

/** clave → { nombre, cond }. Incluye "todos" y un indicador por tipo de diabetes. */
export const INDICADORES = new Map([
  ["todos", { nombre: "Todos los pacientes", cond: "1" }],
  ...TIPOS.map(([k, nombre]) => [`tipo_${k}`, { nombre, cond: `b.tipo = '${k}'` }]),
  ...[...HBA1C, ...SECCIONES.flatMap((s) => s.indicadores)].map(([k, nombre, cond]) => [k, { nombre, cond }]),
]);

/** Valida los filtros que llegan por URL. `unidadId` ya viene limitado al alcance del usuario. */
export function leerFiltros(query, unidadId) {
  const periodo = PERIODOS.includes(Number(query.periodo)) && query.periodo !== "" && query.periodo != null
    ? Number(query.periodo) : 12;
  return {
    periodo,
    unidadId,
    tipo: TIPOS.some(([k]) => k === query.tipo) ? query.tipo : "",
    sexo: ["F", "M"].includes(query.sexo) ? query.sexo : "",
    edad: EDADES[query.edad] ? query.edad : "",
    activos: query.estatus === "activos",
  };
}

const desdeHace = (col, meses) => (meses ? `${col} >= CURDATE() - INTERVAL ${Number(meses)} MONTH` : "1");
const si = (...cols) => cols.map((c) => `${c} = 'SI'`).join(" OR ");

/** Consulta con una fila por paciente. `conTipo` = false ignora el filtro de tipo (para la distribución). */
function base(f, { conTipo = true, union = "" } = {}) {
  const P = f.periodo;
  const sql = `
  SELECT p.id, p.expediente, p.folio_renaced, p.nombre, p.ap_pat, p.ap_mat, p.sexo, p.estatus_id, p.unidad_servicio_id,
    TIMESTAMPDIFF(YEAR, p.fecha_nacimiento, CURDATE()) AS edad,
    CASE
      WHEN d.tipo_diabetes_id = 1 THEN 'tipo1'
      WHEN d.tipo_diabetes_id = 2 THEN 'tipo2'
      WHEN d.tipo_diabetes_id = 3 THEN 'gestacional'
      WHEN d.tipo_diabetes_id = 4 THEN CASE d.tipo_diabetes_otra_id
        WHEN 1 THEN 'mody' WHEN 2 THEN 'lada' WHEN 3 THEN 'pancreas' WHEN 4 THEN 'fibrosis' WHEN 5 THEN 'neonatal' ELSE 'otro' END
      ELSE 'sin_dx'
    END AS tipo,
    h.hba1c, h.fecha AS hba1c_fecha,
    t.tir,
    tx.dispositivo_id,
    (COALESCE(s.sensor, 0) = 1 OR tx.monit_glucosa_id IS NOT NULL) AS sensor,
    noi.paciente_id IS NOT NULL AS no_insulinico,
    (ev.retinopatia IS TRUE OR ec.retinopatia IS TRUE) AS retinopatia,
    ev.nefropatia IS TRUE AS nefropatia,
    ev.neuropatia IS TRUE AS neuropatia,
    (ev.pie IS TRUE OR ec.pie IS TRUE) AS pie,
    ev.cardiovascular IS TRUE AS cardiovascular,
    e.cetoacidosis IS TRUE AS cetoacidosis,
    e.hipo_severa IS TRUE AS hipo_severa,
    e.hospitalizacion IS TRUE AS hospitalizacion,
    c6.paciente_id IS NOT NULL AS consulta_6m,
    COALESCE(lab.hba1c_12m, 0) AS hba1c_12m,
    COALESCE(lab.rinon_12m, 0) AS rinon_12m,
    COALESCE(lab.lipidos_12m, 0) AS lipidos_12m,
    ec.ojos_12m IS TRUE AS ojos_12m,
    ec.pies_12m IS TRUE AS pies_12m
  FROM paciente p
  LEFT JOIN diagnostico d ON d.id = (SELECT MAX(dx.id) FROM diagnostico dx WHERE dx.paciente_id = p.id)
  LEFT JOIN (
    SELECT paciente_id, hba1c, fecha_muestra AS fecha,
           ROW_NUMBER() OVER (PARTITION BY paciente_id ORDER BY fecha_muestra DESC, id DESC) AS rn
      FROM laboratorio WHERE hba1c BETWEEN 3 AND 20 AND ${desdeHace("fecha_muestra", P)}
  ) h ON h.paciente_id = p.id AND h.rn = 1
  LEFT JOIN (
    SELECT paciente_id, tir, ROW_NUMBER() OVER (PARTITION BY paciente_id ORDER BY fecha DESC) AS rn
      FROM (
        SELECT paciente_id, tiempo_rango_2s AS tir, fecha_registro AS fecha FROM monitoreo_periodo
         WHERE tiempo_rango_2s > 0 AND tiempo_rango_2s <= 100 AND ${desdeHace("fecha_registro", P)}
        UNION ALL
        SELECT paciente_id, tir, fecha FROM escaneo_mcg
         WHERE tir > 0 AND tir <= 100 AND ${desdeHace("fecha", P)}
      ) x
  ) t ON t.paciente_id = p.id AND t.rn = 1
  LEFT JOIN tratamiento tx ON tx.id = (SELECT MAX(y.id) FROM tratamiento y WHERE y.paciente_id = p.id AND y.activo = 1)
  LEFT JOIN (
    SELECT paciente_id, (continuo = 'SI' OR flash_libre = 'SI') AS sensor,
           ROW_NUMBER() OVER (PARTITION BY paciente_id ORDER BY fecha_registro DESC, id DESC) AS rn
      FROM monitoreo_periodo
  ) s ON s.paciente_id = p.id AND s.rn = 1
  LEFT JOIN (
    SELECT DISTINCT paciente_id FROM tratamiento_oral WHERE activo = 1 AND antidiabetico_id NOT IN (11, 12)
  ) noi ON noi.paciente_id = p.id
  LEFT JOIN (
    SELECT paciente_id,
      MAX(retinopatia_id IS NOT NULL) AS retinopatia,
      MAX(nefropatia_id IS NOT NULL) AS nefropatia,
      MAX(neuropatia_id IS NOT NULL OR neuropatia_autonomica_id IS NOT NULL) AS neuropatia,
      MAX(pie_diabetico_id IS NOT NULL) AS pie,
      MAX(enf_cardiovascular_id IS NOT NULL OR enf_vascular_id IS NOT NULL) AS cardiovascular
    FROM evaluacion GROUP BY paciente_id
  ) ev ON ev.paciente_id = p.id
  LEFT JOIN (
    SELECT paciente_id,
      MAX(${si("ret_no_prolif_d", "ret_no_prolif_i", "ret_prolif_d", "ret_prolif_i")}) AS retinopatia,
      MAX(${si("ulceracion_aguda_d", "ulceracion_aguda_i", "ulceracion_curada_d", "ulceracion_curada_i")}) AS pie,
      MAX(fecha_ojos >= CURDATE() - INTERVAL 12 MONTH) AS ojos_12m,
      MAX(fecha_pies >= CURDATE() - INTERVAL 12 MONTH) AS pies_12m
    FROM evaluacion_complementaria GROUP BY paciente_id
  ) ec ON ec.paciente_id = p.id
  LEFT JOIN (
    SELECT paciente_id,
      MAX(tipo = 'CETOACIDOSIS') AS cetoacidosis,
      MAX(tipo = 'HIPOGLUCEMIA_SEVERA') AS hipo_severa,
      MAX(tipo = 'HOSPITALIZACION' OR requirio_hospitalizacion = 1) AS hospitalizacion
    FROM evento WHERE ${desdeHace("fecha", P)} GROUP BY paciente_id
  ) e ON e.paciente_id = p.id
  LEFT JOIN (
    SELECT DISTINCT paciente_id FROM consulta WHERE fecha_consulta >= CURDATE() - INTERVAL 6 MONTH
  ) c6 ON c6.paciente_id = p.id
  LEFT JOIN (
    SELECT paciente_id,
      MAX(hba1c IS NOT NULL) AS hba1c_12m,
      MAX(microalbuminuria IS NOT NULL OR creatinina IS NOT NULL OR rel_album_creat IS NOT NULL) AS rinon_12m,
      MAX(colesterol_total IS NOT NULL OR ldl IS NOT NULL OR trigliceridos IS NOT NULL) AS lipidos_12m
    FROM laboratorio WHERE fecha_muestra >= CURDATE() - INTERVAL 12 MONTH GROUP BY paciente_id
  ) lab ON lab.paciente_id = p.id`;

  const where = [];
  const params = [];
  if (f.unidadId) { where.push("b.unidad_servicio_id IN (?)"); params.push(f.unidadId); }
  if (f.sexo) { where.push("b.sexo = ?"); params.push(f.sexo); }
  if (f.edad) { where.push("b.edad BETWEEN ? AND ?"); params.push(...EDADES[f.edad]); }
  if (f.activos) where.push("b.estatus_id = 1");
  if (conTipo && f.tipo) { where.push("b.tipo = ?"); params.push(f.tipo); }
  return { from: `FROM (${sql}) b ${union} WHERE ${where.length ? where.join(" AND ") : "1"}`, params };
}

const sumas = (lista) => lista.map(([k, , cond]) => `COALESCE(SUM(${cond}), 0) AS ${k}`).join(",\n");

export async function resumenIndicadores(db, f) {
  const sinTipo = base(f, { conTipo: false });
  const conTipo = base(f);
  const [[porTipo], [[valores]]] = await Promise.all([
    db.query(`SELECT b.tipo, COUNT(*) AS total, ${sumas(HBA1C)} ${sinTipo.from} GROUP BY b.tipo`, sinTipo.params),
    db.query(
      `SELECT COUNT(*) AS total, COALESCE(SUM(b.estatus_id = 1), 0) AS activos,
         ${sumas([...HBA1C, ...SECCIONES.flatMap((s) => s.indicadores)])} ${conTipo.from}`,
      conTipo.params
    ),
  ]);

  const numeros = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === "tipo" ? v : Number(v)]));
  const orden = TIPOS.map(([k]) => k);
  return {
    valores: numeros(valores),
    tipos: porTipo.map(numeros)
      .sort((a, b) => orden.indexOf(a.tipo) - orden.indexOf(b.tipo))
      .map((r) => ({ ...r, nombre: TIPOS.find(([k]) => k === r.tipo)[1] })),
  };
}

/** Pacientes que cumplen un indicador. Sin `pagina` devuelve todos (para el Excel). */
export async function pacientesDeIndicador(db, f, indicador, pagina, limite = 50) {
  const b = base(f);
  const from = `${b.from} AND (${INDICADORES.get(indicador).cond})`;
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total ${from}`, b.params);
  const [filas] = await db.query(
    `SELECT b.id, b.expediente, b.folio_renaced, b.nombre, b.ap_pat, b.ap_mat, b.sexo, b.edad, b.tipo,
            b.hba1c, b.hba1c_fecha, b.tir,
            (SELECT u.nombre FROM unidad_servicio_salud u WHERE u.id = b.unidad_servicio_id) AS clinica
       ${from} ORDER BY b.ap_pat, b.ap_mat, b.nombre, b.id ${pagina ? "LIMIT ? OFFSET ?" : ""}`,
    pagina ? [...b.params, limite, (pagina - 1) * limite] : b.params
  );
  return {
    total,
    filas: filas.map((r) => ({ ...r, tipo_nombre: TIPOS.find(([k]) => k === r.tipo)[1] })),
  };
}

// ── Pendientes por médico ────────────────────────────────────────────────────
// Mismas condiciones de "seguimiento pendiente" de los indicadores, sobre pacientes activos.
// El médico de un paciente es quien atendió su última consulta.
const CORTOS = { sin_consulta: "Consulta", sin_hba1c: "HbA1c", sin_ojos: "Ojos", sin_rinon: "Riñón", sin_pies: "Pies", sin_lipidos: "Lípidos" };
export const PENDIENTES = SECCIONES.find((s) => s.id === "seguimiento").indicadores;

const ULTIMA = `LEFT JOIN (
  SELECT paciente_id, medico_curp, fecha_consulta,
         ROW_NUMBER() OVER (PARTITION BY paciente_id ORDER BY fecha_consulta DESC, id DESC) AS rn
    FROM consulta WHERE medico_curp IS NOT NULL AND medico_curp <> ''
) u ON u.paciente_id = b.id AND u.rn = 1`;

/** `medico`: "todos", "sin" o la CURP; si no viene, los del usuario (`miCurp`) cuando tiene pacientes. */
export async function pendientesPorMedico(db, { unidadId, medico, miCurp, meses, pendiente, pagina, limite = 50 }) {
  // Sin `pagina` devuelve todos (para el Excel)
  const b = base(leerFiltros({ periodo: 12, estatus: "activos" }, unidadId), { union: ULTIMA });

  const [medicos] = await db.query(
    `SELECT m.curp, CONCAT_WS(' ', m.nombre, m.ap_pat, m.ap_mat) AS nombre, COUNT(*) AS pacientes
       FROM paciente p
       JOIN (SELECT paciente_id, medico_curp,
                    ROW_NUMBER() OVER (PARTITION BY paciente_id ORDER BY fecha_consulta DESC, id DESC) AS rn
               FROM consulta WHERE medico_curp IS NOT NULL AND medico_curp <> '') u ON u.paciente_id = p.id AND u.rn = 1
       JOIN medico m ON m.curp = u.medico_curp
      WHERE p.estatus_id = 1 ${unidadId ? "AND p.unidad_servicio_id IN (?)" : ""}
      GROUP BY m.curp, nombre ORDER BY nombre`,
    unidadId ? [unidadId] : []
  );
  const elegido = medico || (medicos.some((m) => m.curp === miCurp) ? miCurp : "todos");

  const where = [];
  const params = [...b.params];
  if (elegido === "sin") where.push("u.medico_curp IS NULL");
  else {
    if (elegido !== "todos") { where.push("u.medico_curp = ?"); params.push(elegido); }
    if (meses) where.push(`u.fecha_consulta >= CURDATE() - INTERVAL ${Number(meses)} MONTH`);
  }
  const from = `${b.from}${where.map((w) => ` AND ${w}`).join("")}`;
  const alguno = PENDIENTES.map(([, , cond]) => `(${cond})`).join(" OR ");

  const [[cuentas]] = await db.query(
    `SELECT COALESCE(SUM(${alguno}), 0) AS con_pendiente, ${sumas(PENDIENTES)} ${from}`, params
  );
  const filtro = PENDIENTES.find(([k]) => k === pendiente);
  const total = Number(filtro ? cuentas[filtro[0]] : cuentas.con_pendiente);
  const [filas] = await db.query(
    `SELECT b.id, b.expediente, b.nombre, b.ap_pat, b.ap_mat, b.edad, b.tipo,
            (SELECT c.telefonos FROM paciente c WHERE c.id = b.id) AS telefonos,
            (SELECT CONCAT_WS(' ', m.nombre, m.ap_pat, m.ap_mat) FROM medico m WHERE m.curp = u.medico_curp) AS medico,
            DATE_FORMAT(u.fecha_consulta, '%Y-%m-%d') AS ultima_consulta,
            ${PENDIENTES.map(([k, , cond]) => `(${cond}) AS ${k}`).join(", ")}
       ${from} AND (${filtro ? filtro[2] : alguno})
      ORDER BY u.fecha_consulta DESC, b.ap_pat, b.ap_mat, b.id ${pagina ? "LIMIT ? OFFSET ?" : ""}`,
    pagina ? [...params, limite, (pagina - 1) * limite] : params
  );

  return {
    medico: elegido,
    medicos: medicos.map((m) => ({ ...m, pacientes: Number(m.pacientes) })),
    conPendiente: Number(cuentas.con_pendiente),
    tipos: PENDIENTES.map(([clave, nombre]) => ({ clave, nombre, corto: CORTOS[clave], total: Number(cuentas[clave]) })),
    total,
    limite,
    filas: filas.map(({ tipo, ...r }) => ({
      ...r,
      tipo_nombre: TIPOS.find(([k]) => k === tipo)[1],
      pendientes: PENDIENTES.map(([k]) => k).filter((k) => Number(r[k]) === 1),
    })),
  };
}
