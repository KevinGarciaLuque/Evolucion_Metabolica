import ExcelJS from "exceljs";
import { createRequire } from "module";
import { INTERNAS, TEXTO_LIBRE, SECCIONES, etiqueta, crearTraductor } from "./expedienteExcel.js";

// "Listado" de una clínica con el mismo formato (627 columnas, mismos encabezados y colores)
// que el del sistema anterior. Hay UNA fila por consulta: los datos de cada fila son los
// vigentes a la fecha de esa consulta (la más reciente muestra todo lo último registrado).
// Lo que el sistema no guarda queda en blanco. Se lee por bloques y se escribe en streaming.
// La segunda hoja, "Historial", trae TODOS los registros (un renglón por registro, con su fecha),
// también los que en la primera hoja quedan tapados por uno más reciente.

const PLANTILLA = createRequire(import.meta.url)("./listadoPlantilla.json"); // [encabezado, ancho, color]
const BLOQUE = 300;

const vacio = (v) => v === null || v === undefined || v === "";
const num = (v) => (vacio(v) ? null : Number.isFinite(Number(v)) ? Number(v) : v);
const dia = (v) => (v ? String(v).slice(0, 10) : null);
const mayus = (v) => (vacio(v) ? null : String(v).toUpperCase());
const sinAcentos = (v) => String(v ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const siNo = (v) => (vacio(v) ? null : Number(v) ? "SI" : "NO");
const soloSi = (v) => (v === "SI" ? "SI" : null);
const anios = (desde, hasta) => {
  const a = dia(desde), b = dia(hasta);
  if (!a || !b) return null;
  const n = Number(b.slice(0, 4)) - Number(a.slice(0, 4)) - (b.slice(5) < a.slice(5) ? 1 : 0);
  return n >= 0 ? n : null;
};

// ── Lectura ──────────────────────────────────────────────────────────────────
// [nombre, tabla] de todo lo que cuelga de paciente_id
const TABLAS = [
  ["diagnostico", "diagnostico"], ["consultas", "consulta"], ["estatus", "paciente_cambio_estatus"],
  ["patologias", "patologia"], ["ago", "antecedentes_go"], ["gestas", "antecedente_embarazo"],
  ["embarazos", "embarazo"], ["reclasificaciones", "reclasificacion"], ["estilos", "estilovida"],
  ["educacion", "educacion"], ["monitoreos", "monitoreo_periodo"], ["labs", "laboratorio"],
  ["tratamientos", "tratamiento"], ["orales", "tratamiento_oral"], ["otros", "tratamiento_otx"],
  ["ajustes", "tratamiento_ajuste_dosis"], ["eventos", "evento"], ["cuestionarios", "evento_cuestionario"],
  ["comorbilidades", "comorbilidad"], ["evaluaciones", "evaluacion"], ["ojosPies", "evaluacion_complementaria"],
  ["toxicomanias", "toxicomanias"],
];

async function consultar(db, sql, params = []) {
  try {
    const [rows] = await db.query(sql, params);
    return rows;
  } catch (e) {
    if (e.code === "ER_NO_SUCH_TABLE") return []; // base sin esa sección todavía
    throw e;
  }
}

const agrupar = (rows, clave) => {
  const m = new Map();
  for (const r of rows) {
    if (!m.has(r[clave])) m.set(r[clave], []);
    m.get(r[clave]).push(r);
  }
  return m;
};

async function leerBloque(db, ids) {
  const datos = {};
  for (const [nombre, tabla] of TABLAS) {
    datos[nombre] = agrupar(await consultar(db, `SELECT * FROM ${tabla} WHERE paciente_id IN (?) ORDER BY id`, [ids]), "paciente_id");
  }
  const idsDe = (mapa) => [...mapa.values()].flat().map((r) => r.id);
  const trat = idsDe(datos.tratamientos), aj = idsDe(datos.ajustes);
  datos.insulinas = agrupar(trat.length
    ? await consultar(db, "SELECT * FROM tratamiento_insulina_detalle WHERE tratamiento_id IN (?)", [trat]) : [], "tratamiento_id");
  datos.insulinasAjuste = agrupar(aj.length
    ? await consultar(db, "SELECT * FROM tratamiento_ajuste_dosis_detalle WHERE ajuste_id IN (?)", [aj]) : [], "ajuste_id");
  return datos;
}

async function leerCatalogos(db) {
  const mapa = async (sql) => new Map((await consultar(db, sql)).map((r) => [String(r.k), r.v]));
  const cat = (tabla, col = "descripcion", k = "id") => mapa(`SELECT ${k} AS k, ${col} AS v FROM ${tabla}`);
  return {
    estatus: await cat("cat_paciente_estatus"), baja: await cat("cat_paciente_causa_baja"),
    educativo: await cat("cat_nivel_educativo"), ingreso: await cat("cat_nivel_ingreso"),
    institucion: await mapa("SELECT id AS k, COALESCE(NULLIF(siglas,''), nombre) AS v FROM cat_institucion_ss"),
    estado: await cat("cat_estado", "nombre", "clave"),
    municipio: await mapa("SELECT CONCAT(estado_cve,'|',clave) AS k, nombre AS v FROM cat_municipio"),
    medico: await mapa("SELECT curp AS k, CONCAT_WS(' ', ap_pat, ap_mat, nombre) AS v FROM medico"),
    tipoDm: await cat("cat_tipo_diabetes"), terapia: await cat("cat_terapia"),
    esquema: await cat("cat_esquemas_insulinas"), calculo: await cat("cat_calculo_dosis_insulinas"),
    dispositivo: await cat("cat_dispositivo"), micro: await cat("cat_microinfusora", "marca"),
    subMicro: await cat("cat_sub_microinfusora", "modelo"), glucometro: await cat("cat_glucometro", "marca"),
    monitor: await cat("cat_monit_glucosa"), subMonitor: await cat("cat_sub_monit_glucosa", "marca"),
    antidiabetico: await cat("cat_antidiabetico", "nombre"),
    retinopatia: await cat("cat_retinopatia"), nefropatia: await cat("cat_nefropatia"),
    neuropatia: await cat("cat_neuropatia"), autonomica: await cat("cat_neuropatia_autonomica"),
    pie: await cat("cat_pie_diabetico"), cardio: await cat("cat_enfermedad_cardiovascular_periferica"),
    vascular: await cat("cat_enfermedad_vascular_periferica"),
  };
}

// ── Hoja "Historial" ─────────────────────────────────────────────────────────
// Tablas de detalle: no son un registro aparte, se escriben junto a su registro principal
const DETALLE_DE = {
  tratamiento: ["tratamiento_insulina_detalle", "tratamiento_id"],
  tratamiento_ajuste_dosis: ["tratamiento_ajuste_dosis_detalle", "ajuste_id"],
};
const TABLAS_DETALLE = new Set(Object.values(DETALLE_DE).map(([t]) => t));
// Columna que da la fecha de cada registro (la primera que tenga valor)
const COLS_FECHA = ["fecha_consulta", "fecha_muestra", "fecha_evaluacion", "fecha_ajuste", "fecha_inicio", "fecha_dx", "fecha_diagnostico",
  "fecha_registro", "fecha_estudio", "fecha_documento", "fecha_ultima_mens", "fecha", "fecha_ojos", "fecha_pies"];
const MAX_CELDA = 32000; // límite de Excel por celda: 32,767

async function filasHistorial(db, pacientes, traducir, anonimo) {
  const ids = pacientes.map((p) => p.id);
  const porPaciente = new Map(ids.map((id) => [id, []]));
  const visible = (col) => !INTERNAS.has(col) && !(anonimo && TEXTO_LIBRE.has(col));
  const texto = async (tabla, registro) => {
    const partes = [];
    for (const [col, v] of Object.entries(registro)) {
      if (!visible(col)) continue;
      const dato = await traducir(tabla, col, v, registro);
      if (dato !== null) partes.push(`${etiqueta(col)}: ${dato}`);
    }
    return partes.join(" · ");
  };

  for (const [seccion, tabla] of SECCIONES) {
    if (TABLAS_DETALLE.has(tabla) || (anonimo && tabla === "paciente_documento")) continue;
    const registros = await consultar(db, `SELECT * FROM ${tabla} WHERE paciente_id IN (?)`, [ids]);
    if (!registros.length) continue;
    const [tablaDetalle, llave] = DETALLE_DE[tabla] || [];
    const detalles = agrupar(tablaDetalle
      ? await consultar(db, `SELECT * FROM ${tablaDetalle} WHERE ${llave} IN (?)`, [registros.map((r) => r.id)]) : [], llave);
    for (const r of registros) {
      const partes = [await texto(tabla, r)];
      for (const d of detalles.get(r.id) || []) partes.push(`[${await texto(tablaDetalle, d)}]`);
      porPaciente.get(r.paciente_id)?.push({
        seccion, fecha: dia(COLS_FECHA.map((c) => r[c]).find(Boolean)), detalle: partes.filter(Boolean).join(" · ").slice(0, MAX_CELDA),
      });
    }
  }

  return pacientes.flatMap((p) => {
    const nombre = anonimo ? `Paciente ${p.id}` : [p.nombre, p.ap_pat, p.ap_mat].filter(Boolean).join(" ");
    return porPaciente.get(p.id)
      .sort((a, b) => (a.fecha || "").localeCompare(b.fecha || ""))
      .map((x) => [p.id, anonimo ? null : p.expediente, nombre, x.fecha, x.seccion, x.detalle]);
  });
}

// ── Armado de una fila ───────────────────────────────────────────────────────
// Posiciones: las del Excel original, empezando en 1.
function armarFila({ p, consulta, datos, cat, clinica, hoy, anonimo }) {
  const fila = new Array(PLANTILLA.length).fill(null);
  const set = (col, ...valores) => valores.forEach((v, i) => { if (!vacio(v)) fila[col - 1 + i] = v; });
  const txt = (mapa, id) => (vacio(id) ? null : mapa.get(String(id)) ?? id);
  const libre = (v) => (anonimo ? null : v);

  const todas = datos.consultas.get(p.id) || [];
  const fechaPorId = new Map(todas.map((c) => [c.id, dia(c.fecha_consulta)]));
  const esUltima = !consulta || consulta === todas[todas.length - 1];
  const corte = consulta ? dia(consulta.fecha_consulta) : null;

  // Registros de una sección vigentes a la fecha de la fila, del más antiguo al más reciente.
  const hasta = (nombre, campo) => {
    const fecha = (r) => (r.consulta_id != null && fechaPorId.get(r.consulta_id)) || (campo ? dia(r[campo]) : null);
    return (datos[nombre].get(p.id) || [])
      .map((r) => ({ ...r, _f: fecha(r) }))
      .filter((r) => esUltima || !r._f || r._f <= corte)
      .sort((a, b) => (a._f || "").localeCompare(b._f || "") || a.id - b.id);
  };
  const ultimo = (nombre, campo) => hasta(nombre, campo).at(-1);

  const dx = (datos.diagnostico.get(p.id) || []).at(-1);
  const fechaDx = dia(dx?.fecha_diagnostico);

  // ── Identificación ──
  set(1, p.id);
  if (anonimo) set(5, `Paciente ${p.id}`);
  else {
    set(2, /^\d{1,15}$/.test(p.expediente || "") ? Number(p.expediente) : p.expediente);
    set(4, p.iniciales, [p.nombre, p.ap_pat, p.ap_mat].filter(Boolean).join(" "), dia(p.fecha_nacimiento));
  }
  set(3, p.fecha_alta, null, null, null);
  set(7, anios(p.fecha_nacimiento, hoy), p.sexo, mayus(txt(cat.estatus, p.estatus_id)));
  set(10, mayus(txt(cat.baja, (datos.estatus.get(p.id) || []).at(-1)?.causa_baja_id)));
  set(11, txt(cat.educativo, p.nivel_educativo_id), txt(cat.ingreso, p.nivel_ingresos_id), txt(cat.institucion, p.seguro_medico_id),
    siNo(p.tiene_aviso_privacidad), siNo(p.tiene_consentimiento), txt(cat.estado, p.estado_residencia),
    anonimo ? null : cat.municipio.get(`${p.estado_residencia}|${p.municipio_residencia}`), clinica);
  set(19, mayus(txt(cat.medico, consulta?.medico_curp && consulta.medico_curp !== "DESCONOCIDO" ? consulta.medico_curp : p.medico_curp)));

  // ── Diagnóstico ──
  if (dx) {
    const sd = (v) => (vacio(v) ? "SD" : v);
    set(20, mayus(txt(cat.tipoDm, dx.tipo_diabetes_id)), fechaDx, fechaDx ? (Number(dx.fecha_approx) ? "Aproximada" : "Exacta") : null,
      anios(fechaDx, hoy) ?? "SD", dx.edad_diagnostico ?? anios(p.fecha_nacimiento, fechaDx) ?? "SD",
      num(dx.peso), num(dx.estatura), num(dx.imc), num(dx.pa_sistolica), num(dx.pa_diastolica),
      sd(dx.cetoacidosis), num(dx.cetoacidosis_ph), num(dx.cetoacidosis_bicarbonato), num(dx.glucemia_azar), num(dx.hba1c), num(dx.peptido_c),
      num(dx.anti_gad_valor) ?? dx.anti_gad, num(dx.anti_insulina_valor) ?? dx.anti_insulina, num(dx.anti_islotes_valor) ?? dx.anti_islotes,
      num(dx.anti_ia2_valor) ?? dx.anti_ia2, num(dx.anti_zct8_valor) ?? dx.anti_zct8,
      sd(dx.hospitalizacion), num(dx.hospitalizacion_dias));
    set(44, sd(dx.terapia_intensiva), num(dx.terapia_intensiva_dias));
    const familia = (col, respuesta, familiares, grado) => {
      const lista = String(familiares || "").split(",").map((s) => s.trim()).filter(Boolean);
      const primero = (n) => /^(mama|papa|madre|padre|hij)/.test(sinAcentos(n));
      set(col, sd(respuesta),
        lista.filter(primero).join(", ").toUpperCase() || (Number(grado) === 1 ? "SI" : null),
        lista.filter((n) => !primero(n)).join(", ").toUpperCase() || (Number(grado) === 2 ? "SI" : null));
    };
    familia(46, dx.antec_dm1, dx.antec_dm1_familiares, dx.antec_dm1_grado);
    familia(49, dx.antec_dm2, dx.antec_dm2_familiares, dx.antec_dm2_grado);
    set(52, dx.nacido_por, sd(dx.lactancia_materna));
    set(55, sd(dx.hipotiroidismo_dx), mayus(txt(cat.terapia, dx.terapia_id)));
    set(71, mayus(txt(cat.esquema, dx.esquema_insulina_id)), mayus(txt(cat.calculo, dx.calculo_dosis_id)), num(dx.dosis_prescrita),
      mayus(txt(cat.dispositivo, dx.dispositivo_id)), mayus(txt(cat.institucion, dx.institucion_id)));
  }

  // ── Patologías ──
  const patologias = hasta("patologias", null).filter((x) => x.activa !== 0);
  if (patologias.length) {
    const PATOLOGIAS = [/hipotiroid/, /celia/, /addison/, /vitiligo/, /graves/, /hipertens/, /dislipid/, /hiperuric/, /^gota/];
    const usadas = new Set();
    PATOLOGIAS.forEach((re, i) => {
      const x = patologias.find((r) => re.test(sinAcentos(r.nombre)));
      if (x) usadas.add(x);
      set(76 + i * 2, x ? "SI" : "NO", x?.fecha_dx ? Number(String(x.fecha_dx).slice(0, 4)) : x ? "SE DESCONOCE" : null);
    });
    set(94, libre(patologias.filter((x) => !usadas.has(x)).map((x) => x.observaciones || x.nombre).join("; ")));
  }

  // ── La consulta de esta fila ──
  if (consulta) {
    set(95, corte, num(consulta.peso), num(consulta.estatura), num(consulta.imc), num(consulta.cintura), num(consulta.cadera),
      num(consulta.pa_sistolica), num(consulta.pa_diastolica));
  }

  // ── Gineco-obstétricos ──
  const ago = (datos.ago.get(p.id) || []).at(-1);
  if (ago) {
    set(103, num(ago.menarca), dia(ago.fum), ago.visa, ago.mac);
    set(137, ago.peso_4000, ago.menopausia, dia(ago.menopausia_fecha), ago.tipo_menopausia, ago.trh);
  }
  for (const g of datos.gestas.get(p.id) || []) {
    if (g.num_embarazo >= 1 && g.num_embarazo <= 10) set(107 + (g.num_embarazo - 1) * 3, g.desenlace, dia(g.fecha), g.con_diabetes);
  }
  const emb = ultimo("embarazos", "fecha_ultima_mens");
  if (emb) {
    set(142, emb.fecha_captura, dia(emb.fecha_ultima_mens), dia(emb.fecha_probable_parto));
    set(147, emb.resultado);
    const obs = String(emb.observaciones || "");
    const dato = (re) => obs.match(re)?.[1]?.trim();
    set(222, ["NACIMIENTO", "ABORTO"].includes(emb.resultado) ? emb.resultado : null, dato(/Vía: ([^,]+)/));
    set(225, dia(emb.fecha_parto), num(emb.semanas_gestacion), dato(/Género: ([^,]+)/),
      num(dato(/Peso RN: ([\d.]+)/)), num(dato(/Talla: ([\d.]+)/)));
  }
  set(231, "-");

  const reclas = ultimo("reclasificaciones", "fecha");
  if (reclas) set(301, mayus(txt(cat.tipoDm, reclas.tipo_diabetes_nuevo_id)));

  // ── Estilo de vida y educación ──
  const ev = ultimo("estilos", null);
  if (ev) {
    set(302, ev._f, ev.dieta_especial);
    set(305, ev.actividad_fisica, num(ev.minutos_semana), /conteo/i.test(ev.tipo_dieta || "") ? "SI" : null);
  }
  const edu = hasta("educacion", "fecha");
  if (edu.length) {
    const tiene = (re) => (edu.some((e) => re.test(sinAcentos(e.tema))) ? "SI" : null);
    set(308, edu.at(-1)._f, tiene(/conteo/), tiene(/glucemico/), tiene(/hipogluc|hipergluc/), tiene(/ajuste de dosis/));
  }

  // ── Monitoreo (2 semanas y 3 meses) ──
  const m = ultimo("monitoreos", "fecha_registro");
  if (m) {
    set(313, m._f, m.automonitoreo, m.automonitoreo_donde, txt(cat.glucometro, m.glucometro_id), num(m.num_mediciones), m.dsm,
      m.cetonas, m.cetonas_donde, m.continuo === "SI" || m.flash_libre === "SI" ? "SI" : m.continuo,
      mayus(txt(cat.monitor, m.continuo_marca)), mayus(txt(cat.subMonitor, m.continuo_sub)),
      num(m.flash_escaneos), num(m.continuo_semanas ?? m.flash_semanas), m.continuo_porcentaje);
    const METRICAS = ["glucosa_prom", "tiempo_rango", "tiempo_rango_obj", "tiempo_rango_obj_emb", "per_250", "per_180",
      "per_140", "per_70", "per_63", "per_54", "img", "sensor", "desv_std", "cohef_var"];
    set(327, ...METRICAS.map((c) => num(m[`${c}_2s`])));
    set(341, ...METRICAS.map((c) => num(m[`${c}_3m`])));
  }

  // ── Laboratorio ──
  const l = ultimo("labs", "fecha_muestra");
  if (l) {
    set(355, l._f, l.consulta_id, l.consulta_id != null ? fechaPorId.get(l.consulta_id) : null,
      num(l.hba1c), num(l.c_peptido), num(l.peptido_c_azar), num(l.glucosa_ayuno), num(l.glucosa_azar),
      num(l.glucosa_postprandial), num(l.vitamina_d), num(l.volumen_urinario), num(l.microalbuminuria));
    [l.anti_gad, l.anti_insulina, l.anti_islotes, l.anti_ia2, l.anti_zct8].forEach((v, i) => set(369 + i * 2, num(v)));
    set(378, num(l.creatinina), num(l.creatinina_urinaria), null, num(l.tasa_filtracion), num(l.rel_album_creat),
      num(l.colesterol_total), num(l.hdl), num(l.ldl), num(l.trigliceridos), num(l.tsh), null, num(l.anti_tpo));
  }

  // ── Tratamiento de insulina vigente ──
  const t = ultimo("tratamientos", "fecha_inicio");
  const aj = ultimo("ajustes", "fecha_ajuste");
  const usaAjuste = aj && (!t || (aj._f || "") >= (t._f || ""));
  const detalle = usaAjuste
    ? (datos.insulinasAjuste.get(aj.id) || []).map((i) => ({ id: i.insulina_id, u: num(i.dosis), iny: num(i.inyecciones) }))
    : (datos.insulinas.get(t?.id) || []).map((i) => ({ id: i.insulina_id, u: num(i.dosis_unidades), iny: i.frecuencia }));
  if (t || aj) set(390, t?._f ?? aj?._f);
  // Columnas (Tx, U., Iny.) en el orden del original; las insulinas sin columna propia van a "Otra"
  const ORDEN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16, 13];
  for (const i of detalle) {
    const pos = ORDEN.indexOf(i.id);
    const col = 391 + (pos >= 0 ? pos : ORDEN.length) * 3;
    set(col, "SI", i.u, i.iny);
  }
  const total = num(t?.total_diaria) ?? num(aj?.dosis_total_dia) ?? (detalle.reduce((s, i) => s + (Number(i.u) || 0), 0) || null);
  const peso = Number(consulta?.peso) || 0;
  set(436, total, num(t?.dosis_por_kilo) ?? num(aj?.dosis_total_kg_dia) ?? (total && peso ? Number((total / peso).toFixed(4)) : null));
  if (t) {
    const esq = Number(t.esquema_insulina_id);
    if (esq) set(438 + (esq >= 1 && esq <= 5 ? esq - 1 : 5), "SI");
    const calculo = sinAcentos(txt(cat.calculo, t.calculo_dosis_id));
    if (calculo) {
      const TIPOS = [/conteo/, /equivalenc/, /fija/, /nivel de glucosa|esquema segun/, /intuic/];
      const pos = TIPOS.findIndex((re) => re.test(calculo));
      if (pos >= 0) set(444 + pos, "SI");
      else if (!/ninguna|desconoce/.test(calculo)) set(449, `SI: ${calculo.toUpperCase()}`);
    }
    const disp = Number(t.dispositivo_id);
    if (disp === 1) set(450, "SI");
    else if (disp === 2) set(451, "SI");
    else if (disp === 3) {
      const marca = txt(cat.micro, t.microinfusora_id), modelo = txt(cat.subMicro, t.sub_microinfusora_id);
      set(452, ["SI", marca && `marca: ${marca}`, modelo && `modelo: ${modelo}`].filter(Boolean).join(", "));
    } else if (disp) set(453, `SI: ${txt(cat.dispositivo, disp)}`);
  }

  // ── Antidiabéticos orales y otros tratamientos (usa, inicio, término) ──
  const terna = (col, r, marca = "SI") => set(col, marca, dia(r.fecha_inicio), esUltima || dia(r.fecha_fin) <= corte ? dia(r.fecha_fin) : null);
  for (const o of hasta("orales", "fecha_inicio")) {
    const id = Number(o.antidiabetico_id);
    if (id >= 1 && id <= 9) terna(454 + (id - 1) * 3, o);
    else terna(481, o, `SI: ${txt(cat.antidiabetico, o.antidiabetico_id)}`);
  }
  const OTX = [/^betablo/, /^alfablo/, /eca\b|ieca/, /angiotensina|ara ii/, /calcio/, /diuretic/, /estatina/, /fibrato/, /levotiroxina/];
  for (const o of hasta("otros", "fecha_inicio")) {
    const pos = OTX.findIndex((re) => re.test(sinAcentos(o.descripcion)));
    if (pos >= 0) terna(484 + pos * 3, o);
    else terna(511, o, anonimo ? "SI" : `SI: ${String(o.descripcion).replace(/^Otro:\s*/i, "")}`);
  }

  // ── Eventos agudos ──
  const eventos = hasta("eventos", "fecha");
  const resp = hasta("cuestionarios", "fecha");
  const evento = (re) => eventos.filter((e) => re.test(e.tipo)).at(-1);
  const respuesta = (campo, ev) => (ev ? "SI" : resp.filter((r) => r[campo]).at(-1)?.[campo] ?? null);
  const leve = evento(/^HIPOGLUCEMIA_(LEVE|NIVEL)/);
  const severa = evento(/^HIPOGLUCEMIA_SEVERA$/);
  const ceto = evento(/^CETOACIDOSIS$/);
  const hosp = evento(/^HOSPITALIZACION$/);
  set(514, respuesta("hipo_leve", leve), num(evento(/^HIPOGLUCEMIA_LEVE$/)?.eventos_semana),
    respuesta("hipo_severa", severa), dia(severa?.fecha), libre(severa?.descripcion),
    severa?.convulsiones, severa?.coma, severa?.perdida_conocimiento,
    respuesta("cetoacidosis", ceto), dia(ceto?.fecha), libre(ceto?.descripcion),
    respuesta("hospitalizacion", hosp), dia(hosp?.fecha), num(hosp?.dias_hospitalizacion ?? hosp?.descripcion?.match(/\((\d+) días\)/)?.[1]),
    libre(hosp?.descripcion?.replace(/\s*\(\d+ días\)$/, "")));

  // ── Complicaciones crónicas ──
  const como = (datos.comorbilidades.get(p.id) || []).at(-1);
  const evals = hasta("evaluaciones", "fecha_evaluacion");
  const evalua = (campo) => evals.filter((e) => e[campo] != null).at(-1)?.[campo];
  let alguna = false;
  // [columna, campo en comorbilidad, campo en evaluacion, catálogo]
  const CRONICAS = [
    [529, "retinopatia", "retinopatia_id", cat.retinopatia], [533, "nefropatia", "nefropatia_id", cat.nefropatia],
    [536, "neuropatia", "neuropatia_id", cat.neuropatia], [540, "vascular_perif", "enf_vascular_id", cat.vascular],
    [543, "cardiovascular", "enf_cardiovascular_id", cat.cardio], [546, "pie_diabetico", "pie_diabetico_id", cat.pie],
  ];
  for (const [col, campo, idCampo, catalogo] of CRONICAS) {
    const fecha = dia(como?.[`${campo}_fecha`]);
    const deComo = como?.[campo] === "SI" && (esUltima || !fecha || fecha <= corte);
    const id = evalua(idCampo);
    const tiene = deComo || id != null;
    alguna ||= tiene;
    if (!tiene && !como && !evals.length) continue;
    set(col, tiene ? "SI" : "NO", tiene ? fecha : null, tiene ? mayus(txt(catalogo, id)) : null);
  }
  if (como?.retinopatia_laser) set(532, como.retinopatia_laser);
  set(539, mayus(txt(cat.autonomica, evalua("neuropatia_autonomica_id"))));

  const op = ultimo("ojosPies", "fecha_captura");
  if (op) {
    const OJOS = ["ret_sin", "ret_no_prolif", "ret_prolif", "fotocoagulacion", "vitrectomia", "cataratas", "glaucoma", "macula"];
    const PIES = ["deformado", "piel_seca", "callosidades", "infeccion", "fisuras", "ulceracion_aguda", "ulceracion_curada", "angioplastia", "onicomicosis"];
    const NEURO = ["vibracion", "monofilamento", "aquiliano", "pedio"];
    set(549, dia(op.fecha_ojos), ...OJOS.flatMap((c) => [soloSi(op[`${c}_d`]), soloSi(op[`${c}_i`])]));
    set(566, dia(op.fecha_pies), ...PIES.flatMap((c) => [soloSi(op[`${c}_d`]), soloSi(op[`${c}_i`])]),
      ...NEURO.flatMap((c) => [op[`${c}_d`], op[`${c}_i`]]));
  }

  // ── Toxicomanías ──
  const tox = ultimo("toxicomanias", null);
  if (tox) {
    const PERIODO = { DIARIO: "DÍA", SEMANAL: "SEMANA", MENSUAL: "MES" };
    set(593, tox._f ?? dia(tox.fecha_captura), tox.tabaco, num(tox.tabaco_cantidad), PERIODO[tox.tabaco_frecuencia],
      tox.alcohol, num(tox.alcohol_cantidad), PERIODO[tox.alcohol_frecuencia]);
    if (tox.drogas === "NO") for (let i = 0; i < 8; i++) set(600 + i * 3, "NO");
  }

  // ── Resumen ──
  const primera = dia(todas[0]?.fecha_consulta);
  set(624, fechaDx, primera, anios(fechaDx, primera) ?? "SD", alguna ? "SI" : "NO");

  return fila;
}

/**
 * Escribe el listado de la clínica directamente en `salida` (respuesta HTTP).
 * @param {import("mysql2/promise").Pool} db
 */
export async function escribirListadoClinica(db, { unidadId, clinica, hoy, nombreHoja, anonimo = false, salida }) {
  const cat = await leerCatalogos(db);
  const wb = new ExcelJS.stream.xlsx.WorkbookWriter({ stream: salida, useStyles: true, useSharedStrings: false });
  const ws = wb.addWorksheet(nombreHoja, { views: [{ state: "frozen", xSplit: 1, ySplit: 1 }] });
  ws.columns = PLANTILLA.map(([, width]) => ({ width }));

  const encabezado = ws.addRow(PLANTILLA.map(([titulo]) => titulo));
  PLANTILLA.forEach(([, , color], i) => {
    const celda = encabezado.getCell(i + 1);
    celda.font = { bold: true, name: "Calibri", size: 11 };
    celda.fill = { type: "pattern", pattern: "solid", fgColor: { argb: color } };
    celda.alignment = { horizontal: "center" };
  });
  encabezado.commit();

  const traducir = await crearTraductor(db);
  const historial = wb.addWorksheet("Historial", { views: [{ state: "frozen", ySplit: 1 }] });
  historial.columns = [8, 16, 36, 13, 24, 120].map((width) => ({ width }));
  const titulos = historial.addRow(["ID", "Expediente", "Nombre", "Fecha", "Sección", "Detalle"]);
  titulos.font = { bold: true };
  titulos.commit();

  let ultimoId = 0;
  for (;;) {
    const [pacientes] = await db.query(
      "SELECT * FROM paciente WHERE unidad_servicio_id = ? AND id > ? ORDER BY id LIMIT ?", [unidadId, ultimoId, BLOQUE]
    );
    if (!pacientes.length) break;
    ultimoId = pacientes[pacientes.length - 1].id;
    const datos = await leerBloque(db, pacientes.map((p) => p.id));
    for (const p of pacientes) {
      const consultas = datos.consultas.get(p.id) || [];
      consultas.sort((a, b) => String(a.fecha_consulta).localeCompare(String(b.fecha_consulta)) || a.id - b.id);
      for (const consulta of consultas.length ? consultas : [null]) {
        ws.addRow(armarFila({ p, consulta, datos, cat, clinica, hoy, anonimo })).commit();
      }
    }
    for (const fila of await filasHistorial(db, pacientes, traducir, anonimo)) historial.addRow(fila).commit();
    if (pacientes.length < BLOQUE) break;
  }

  ws.commit();
  historial.commit();
  await wb.commit();
}
