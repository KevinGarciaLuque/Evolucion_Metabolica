import ExcelJS from "exceljs";
import { textoParametros } from "./parametrosInsulina.js";

// Excel con TODO lo registrado de un paciente en UNA sola hoja: la ficha y, debajo, cada sección
// con su título y su historial en forma de tabla.
// Las secciones sin registros y las columnas vacías no se incluyen. Solo lectura.

// Columna con clave de catálogo → [tabla, columna con el texto]
const CATALOGOS = {
  tipo_diabetes_id: ["cat_tipo_diabetes", "descripcion"],
  tipo_diabetes_anterior_id: ["cat_tipo_diabetes", "descripcion"],
  tipo_diabetes_nuevo_id: ["cat_tipo_diabetes", "descripcion"],
  tipo_diabetes_otra_id: ["cat_tipo_diabetes_otras", "descripcion"],
  terapia_id: ["cat_terapia", "descripcion"],
  terapia_gest_id: ["cat_terapia_gest", "descripcion"],
  esquema_insulina_id: ["cat_esquemas_insulinas", "descripcion"],
  calculo_dosis_id: ["cat_calculo_dosis_insulinas", "descripcion"],
  dispositivo_id: ["cat_dispositivo", "descripcion"],
  microinfusora_id: ["cat_microinfusora", "marca"],
  sub_microinfusora_id: ["cat_sub_microinfusora", "modelo"],
  monit_glucosa_id: ["cat_monit_glucosa", "descripcion"],
  sub_monit_glucosa_id: ["cat_sub_monit_glucosa", "marca"],
  microinfusora_id: ["cat_microinfusora", "marca"],
  sub_microinfusora_id: ["cat_sub_microinfusora", "modelo"],
  monit_glucosa_id: ["cat_monit_glucosa", "descripcion"],
  sub_monit_glucosa_id: ["cat_sub_monit_glucosa", "marca"],
  glucometro_id: ["cat_glucometro", "marca"],
  institucion_id: ["cat_institucion_ss", "nombre"],
  seguro_medico_id: ["cat_institucion_ss", "nombre"],
  retinopatia_id: ["cat_retinopatia", "descripcion"],
  nefropatia_id: ["cat_nefropatia", "descripcion"],
  neuropatia_id: ["cat_neuropatia", "descripcion"],
  neuropatia_autonomica_id: ["cat_neuropatia_autonomica", "descripcion"],
  pie_diabetico_id: ["cat_pie_diabetico", "descripcion"],
  enf_cardiovascular_id: ["cat_enfermedad_cardiovascular_periferica", "descripcion"],
  enf_vascular_id: ["cat_enfermedad_vascular_periferica", "descripcion"],
  insulina_id: ["cat_insulina", "nombre"],
  antidiabetico_id: ["cat_antidiabetico", "nombre"],
  causa_cambio_id: ["cat_causa_cambio_tx", "descripcion"],
  causa_baja_id: ["cat_paciente_causa_baja", "descripcion"],
  estatus_id: ["cat_paciente_estatus", "descripcion"],
  estatus_anterior_id: ["cat_paciente_estatus", "descripcion"],
  estatus_nuevo_id: ["cat_paciente_estatus", "descripcion"],
  nivel_ingresos_id: ["cat_nivel_ingreso", "descripcion"],
  nivel_educativo_id: ["cat_nivel_educativo", "descripcion"],
  pais_nacimiento_id: ["cat_pais", "nombre"],
};

// Columnas internas del sistema: nunca van al Excel
export const INTERNAS = new Set([
  "id", "paciente_id", "consulta_id", "usuario_id", "laboratorio_id", "tratamiento_id", "ajuste_id",
  "unidad_servicio_id", "tratamiento_cve_origen", "archivo", "archivo_pdf", "hash_sha256", "tamano",
  "texto_extraido", "extras", "origen_cve", "aviso_ruta", "consentimiento_ruta",
]);

// Perfiles sin identidad: además se quitan los campos que identifican y los textos libres
const IDENTIDAD = new Set([
  "expediente", "iniciales", "nombre", "ap_pat", "ap_mat", "curp", "fecha_nacimiento", "telefonos", "email",
  "calle_num", "colonia", "codigo_postal", "municipio_nacimiento", "defuncion_folio",
]);
export const TEXTO_LIBRE = new Set([
  "observaciones", "observacion", "comentarios", "descripcion", "hallazgos", "conclusion", "sugerencia",
  "indicacion", "tecnica", "motivo", "titulo", "nombre_original", "ultrasonografista", "educador",
]);

const ETIQUETAS = {
  ap_pat: "Apellido paterno", ap_mat: "Apellido materno", nombre: "Nombre", curp: "CURP", hba1c: "HbA1c (%)",
  imc: "IMC", ica: "Índice cintura-estatura", indice_cc: "Índice cintura-cadera", pa_sistolica: "PA sistólica",
  pa_diastolica: "PA diastólica", hdl: "HDL", ldl: "LDL", tsh: "TSH", gmi: "GMI", cv: "CV", tir: "TIR", tar: "TAR",
  tbr: "TBR", gri: "GRI", fum: "Fecha última menstruación", medico_curp: "Médico", establecimiento_cve: "Establecimiento",
};
const PALABRAS = {
  anios: "años", num: "número", telefonos: "teléfonos", codigo: "código", diagnostico: "diagnóstico", ultima: "última",
  menstruacion: "menstruación", triglicerides: "triglicéridos", trigliceridos: "triglicéridos", peptido: "péptido",
  filtracion: "filtración", clinica: "clínica", medico: "médico", fisica: "física", duracion: "duración",
  minimo: "mínimo", maximo: "máximo", observacion: "observación", descripcion: "descripción", id: "",
};
export const etiqueta = (col) => {
  if (ETIQUETAS[col]) return ETIQUETAS[col];
  const s = col.split("_").map((p) => PALABRAS[p] ?? p).filter(Boolean).join(" ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const vacio = (v) => v === null || v === undefined || v === "";

// [título de la sección, tabla, orden]
export const SECCIONES = [
  ["Diagnóstico", "diagnostico", "fecha_captura DESC"],
  ["Reclasificaciones", "reclasificacion", "fecha DESC"],
  ["Consultas", "consulta", "fecha_consulta DESC"],
  ["Laboratorio", "laboratorio", "fecha_muestra DESC"],
  ["Otros resultados lab", "laboratorio_resultado", "fecha_muestra DESC, nombre"],
  ["Tratamiento", "tratamiento", "fecha_inicio DESC"],
  ["Insulinas", "tratamiento_insulina_detalle", null],
  ["Antidiabéticos", "tratamiento_oral", "fecha_inicio DESC"],
  ["Otros tratamientos", "tratamiento_otx", "fecha_inicio DESC"],
  ["Ajustes de dosis", "tratamiento_ajuste_dosis", "fecha_ajuste DESC"],
  ["Detalle de ajustes", "tratamiento_ajuste_dosis_detalle", null],
  ["Evaluaciones", "evaluacion", "fecha_evaluacion DESC"],
  ["Ojos y pies", "evaluacion_complementaria", "fecha_captura DESC"],
  ["Comorbilidades", "comorbilidad", "fecha_captura DESC"],
  ["Condiciones crónicas", "ccronica", "fecha_dx DESC"],
  ["Patologías", "patologia", "fecha_dx DESC"],
  ["Antecedentes GO", "antecedentes_go", "fecha_captura DESC"],
  ["Embarazos previos", "antecedente_embarazo", "num_embarazo"],
  ["Embarazo", "embarazo", "fecha_captura DESC"],
  ["Educación", "educacion", "fecha DESC"],
  ["Estilo de vida", "estilovida", "fecha_captura DESC"],
  ["Toxicomanías", "toxicomanias", "fecha_captura DESC"],
  ["Eventos", "evento", "fecha DESC"],
  ["Respuestas de eventos", "evento_cuestionario", "fecha DESC"],
  ["Automonitoreo", "monitoreo_periodo", "fecha_registro DESC"],
  ["Glucometrías", "monitoreo", "fecha DESC, hora DESC"],
  ["Reportes MCG", "escaneo_mcg", "fecha DESC"],
  ["Ultrasonidos", "ultrasonido", "fecha_estudio DESC"],
  ["Documentos", "paciente_documento", "fecha_documento DESC"],
  ["Cambios de estatus", "paciente_cambio_estatus", "fecha DESC"],
];

// Las tablas de detalle no tienen paciente_id: se llega por su registro padre y se muestra su fecha
const DETALLES = {
  tratamiento_insulina_detalle: `SELECT t.fecha_inicio, d.* FROM tratamiento_insulina_detalle d
    JOIN tratamiento t ON t.id = d.tratamiento_id WHERE t.paciente_id = ? ORDER BY t.fecha_inicio DESC`,
  tratamiento_ajuste_dosis_detalle: `SELECT a.fecha_ajuste, d.* FROM tratamiento_ajuste_dosis_detalle d
    JOIN tratamiento_ajuste_dosis a ON a.id = d.ajuste_id WHERE a.paciente_id = ? ORDER BY a.fecha_ajuste DESC`,
};

async function leerSeccion(db, tabla, orden, pacienteId) {
  try {
    const sql = DETALLES[tabla] || `SELECT * FROM ${tabla} WHERE paciente_id = ?${orden ? ` ORDER BY ${orden}` : ""}`;
    const [rows] = await db.query(sql, [pacienteId]);
    return rows;
  } catch (e) {
    if (e.code === "ER_NO_SUCH_TABLE") return []; // base sin esa sección todavía
    throw e;
  }
}

/** Devuelve el traductor de una celda según su columna. */
export async function crearTraductor(db) {
  const cache = new Map();
  const mapa = async (clave, sql) => {
    if (!cache.has(clave)) {
      let filas = [];
      try { [filas] = await db.query(sql); }
      catch (e) { if (e.code !== "ER_NO_SUCH_TABLE") throw e; }
      cache.set(clave, new Map(filas.map((f) => [String(f.k), f.v])));
    }
    return cache.get(clave);
  };

  // Las columnas tinyint(1) son casillas de Sí/No
  const [bools] = await db.query(
    `SELECT TABLE_NAME AS t, COLUMN_NAME AS c FROM information_schema.columns
      WHERE table_schema = DATABASE() AND column_type = 'tinyint(1)'`
  );
  const esBool = new Set(bools.map((b) => `${b.t}.${b.c}`));

  return async (tabla, col, v, fila) => {
    if (vacio(v)) return null;
    // En patologías solo se registra el año (estimado) del diagnóstico
    if (tabla === "patologia" && col === "fecha_dx") return v instanceof Date ? v.getFullYear() : Number(String(v).slice(0, 4));
    if (col === "parametros_insulina") return textoParametros(v) || null;
    if (CATALOGOS[col]) {
      const [t, c] = CATALOGOS[col];
      return (await mapa(t + c, `SELECT id AS k, ${c} AS v FROM ${t}`)).get(String(v)) ?? v;
    }
    if (col === "medico_curp") {
      const m = await mapa("medico", "SELECT curp AS k, CONCAT_WS(' ', nombre, ap_pat, ap_mat) AS v FROM medico");
      return m.get(String(v)) || v;
    }
    if (col === "estado_nacimiento" || col === "estado_residencia") {
      return (await mapa("estado", "SELECT clave AS k, nombre AS v FROM cat_estado")).get(String(v)) ?? v;
    }
    if (col === "municipio_nacimiento" || col === "municipio_residencia") {
      const estado = fila[col.replace("municipio", "estado")];
      const m = await mapa("municipio", "SELECT CONCAT(estado_cve, '|', clave) AS k, nombre AS v FROM cat_municipio");
      return m.get(`${estado}|${v}`) ?? v;
    }
    if (esBool.has(`${tabla}.${col}`)) return Number(v) ? "Sí" : "No";
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    if (Buffer.isBuffer(v)) return v.toString("utf8");
    if (typeof v === "object") return JSON.stringify(v);
    // Los DECIMAL llegan como texto: se guardan como número para poder graficar y promediar
    if (typeof v === "string" && /^-?\d{1,9}\.\d+$/.test(v)) return Number(v);
    return v;
  };
}

const AZUL = "FF1A4A7A";
const relleno = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb } });

function titulo(ws, texto) {
  if (ws.rowCount > 1) ws.addRow([]);
  const fila = ws.addRow([texto]);
  fila.font = { bold: true, size: 12, color: { argb: "FFFFFFFF" } };
  // La barra cubre al menos 8 columnas para que se distinga dónde empieza cada sección
  for (let i = 1; i <= 8; i++) fila.getCell(i).fill = relleno(AZUL);
}

function encabezar(ws, titulos) {
  const fila = ws.addRow(titulos);
  fila.font = { bold: true, color: { argb: AZUL } };
  fila.eachCell((c) => {
    c.fill = relleno("FFDBEAFE");
    c.alignment = { vertical: "middle", wrapText: true };
  });
}

function agregar(ws, valores) {
  ws.addRow(valores).alignment = { horizontal: "left", vertical: "top", wrapText: true };
}

// Todas las secciones comparten columnas: el ancho sale del texto más largo, con tope
function ajustarAnchos(ws) {
  ws.columns.forEach((col) => {
    let max = 12;
    col.eachCell((c) => { max = Math.max(max, String(c.value ?? "").length + 2); });
    col.width = Math.min(max, 32);
  });
}

/**
 * @param {import("mysql2/promise").Pool} db
 * @param {object} paciente  Fila de `paciente` (ya validado el acceso), con `unidad` y `edad`
 * @param {{anonimo?: boolean}} opciones
 * @returns {Promise<ExcelJS.Workbook>}
 */
export async function armarExpedienteExcel(db, paciente, { anonimo = false } = {}) {
  const traducir = await crearTraductor(db);
  const oculta = (col) => INTERNAS.has(col) || (anonimo && TEXTO_LIBRE.has(col));
  const wb = new ExcelJS.Workbook();

  const ws = wb.addWorksheet("Expediente", {
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  // ── Ficha (campo / dato) ──
  titulo(ws, "Datos del paciente");
  encabezar(ws, ["Campo", "Dato"]);
  if (anonimo) agregar(ws, ["Paciente", `Paciente ${paciente.id}`]);
  for (const [col, v] of Object.entries(paciente)) {
    if (oculta(col) || (anonimo && IDENTIDAD.has(col))) continue;
    const dato = await traducir("paciente", col, v, paciente);
    if (dato !== null) agregar(ws, [etiqueta(col), dato]);
  }

  // ── Historial por sección ──
  for (const [seccion, tabla, orden] of SECCIONES) {
    if (anonimo && tabla === "paciente_documento") continue;
    const rows = await leerSeccion(db, tabla, orden, paciente.id);
    if (!rows.length) continue;

    const cols = Object.keys(rows[0]).filter((c) => !oculta(c) && rows.some((r) => !vacio(r[c])));
    if (!cols.length) continue;

    titulo(ws, `${seccion} (${rows.length})`);
    encabezar(ws, cols.map(etiqueta));
    for (const r of rows) {
      const celdas = [];
      for (const c of cols) celdas.push(await traducir(tabla, c, r[c], r));
      agregar(ws, celdas);
    }
  }
  ajustarAnchos(ws);

  return wb;
}
