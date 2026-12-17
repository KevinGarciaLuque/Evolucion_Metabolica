// Guarda una consulta completa ("hoja de consulta"): la visita y, solo si traen datos,
// laboratorio, tratamiento, evaluación de complicaciones y educación.
//
// La fecha se captura una sola vez. Cada tabla conserva su propia columna de fecha
// (fecha_muestra, fecha_evaluacion, fecha…), que aquí se llena con la fecha de la consulta,
// así los reportes y la importación del sistema anterior siguen funcionando igual.
// Las fechas que son de otro momento (inicio de tratamiento, toma de muestra) se respetan si llegan.
import { guardarResultadosExtra } from "./resultadosLab.js";
import { limpiarParametros } from "./parametrosInsulina.js";

export const LAB_COLS = [
  "hba1c", "glucosa_ayuno", "glucosa_postprandial", "colesterol_total", "hdl", "ldl",
  "trigliceridos", "creatinina", "tasa_filtracion", "microalbuminuria", "tsh",
  "c_peptido", "anti_gad", "anti_ia2", "insulinemia",
  "glucosa_azar", "peptido_c_azar", "acido_urico", "vitamina_d", "vitamina_b12", "anti_insulina", "anti_islotes",
  "anti_zct8", "anti_tpo", "creatinina_urinaria", "rel_album_creat", "volumen_urinario",
  "archivo_pdf", "observaciones",
];
export const EVAL_COLS = [
  "retinopatia_id", "nefropatia_id", "neuropatia_id", "neuropatia_autonomica_id",
  "pie_diabetico_id", "enf_cardiovascular_id", "enf_vascular_id", "edema_macular", "observaciones",
];

export const ESTILO_COLS = ["actividad_fisica", "tipo_actividad", "dias_semana", "minutos_dia", "minutos_semana", "dieta_especial", "tipo_dieta"];
const TOX_COLS = [
  "tabaco", "tabaco_frecuencia", "tabaco_cantidad", "tabaco_anios", "alcohol", "alcohol_frecuencia", "alcohol_cantidad",
  "vape", "vape_frecuencia", "vape_cantidad", "drogas", "observaciones",
];
// Misma convención que la importación del sistema anterior
const GRAVEDAD_POR_TIPO = {
  HIPOGLUCEMIA_LEVE: "LEVE", HIPOGLUCEMIA_NIVEL1: "NIVEL 1",
  HIPOGLUCEMIA_NIVEL2: "NIVEL 2", HIPOGLUCEMIA_INADVERTIDA: "INADVERTIDA",
};

const PREGUNTAS_EVENTO = [
  "hipo_leve", "hipo_nivel1", "hipo_nivel2", "hipo_inadvertida", "hipo_severa",
  "glucagon_disp", "glucagon_uso", "cetoacidosis", "hospitalizacion",
];

const vacio = (v) => v === undefined || v === null || String(v).trim() === "";
const valor = (v) => (vacio(v) ? null : v);
const hayDatos = (obj, cols) => !!obj && cols.some((c) => !vacio(obj[c]));
const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/;

function errorValidacion(mensaje) {
  const e = new Error(mensaje);
  e.status = 400;
  return e;
}

/** Aplica el tratamiento capturado en una consulta. Devuelve true si guardó algo. */
export async function guardarTratamiento(conn, { pacienteId, consultaId, usuarioId = null, peso, fecha, tratamiento }) {
  if (!tratamiento) return false;
  const insulinas = (tratamiento.insulinas || []).filter((i) => !vacio(i.insulina_id));
  const orales = (tratamiento.orales || []).filter((o) => !vacio(o.antidiabetico_id));
  const otros = (tratamiento.otros || []).filter((o) => !vacio(o.descripcion));
  const inicio = tratamiento.fecha_inicio || fecha;
  const parametros = limpiarParametros(tratamiento.parametros);
  const hayParametros = Object.keys(parametros).length > 0;
  let hayTrat = insulinas.length ||
    ["terapia_id", "esquema_insulina_id", "dispositivo_id", "total_basal", "total_bolo"].some((c) => !vacio(tratamiento[c]));
  // Microinfusora (solo si ese es el dispositivo) y monitor continuo
  const conMicro = String(tratamiento.dispositivo_id) === "3";
  const equipo = {
    microinfusora_id: conMicro ? valor(tratamiento.microinfusora_id) : null,
    sub_microinfusora_id: conMicro ? valor(tratamiento.sub_microinfusora_id) : null,
    monit_glucosa_id: valor(tratamiento.monit_glucosa_id),
    sub_monit_glucosa_id: valor(tratamiento.sub_monit_glucosa_id),
  };
  let soloMonitor = false;
  const [[anterior]] = await conn.query(
    "SELECT * FROM tratamiento WHERE paciente_id = ? AND activo = 1 ORDER BY id DESC LIMIT 1", [pacienteId]
  );
  let datos = tratamiento, detalle = insulinas;
  // Si solo cambian los parámetros, se abre un registro nuevo igual al que estaba en curso: así queda el historial
  if (!hayTrat && hayParametros) {
    hayTrat = true;
    if (anterior) {
      datos = { ...tratamiento };
      for (const c of ["terapia_id", "esquema_insulina_id", "dispositivo_id", "total_basal", "total_bolo"]) datos[c] = anterior[c];
      [detalle] = await conn.query("SELECT * FROM tratamiento_insulina_detalle WHERE tratamiento_id = ?", [anterior.id]);
      if (String(datos.dispositivo_id) === "3") {
        equipo.microinfusora_id = anterior.microinfusora_id;
        equipo.sub_microinfusora_id = anterior.sub_microinfusora_id;
      }
    }
  }
  // Sin insulina (solo orales o ningún medicamento) los parámetros anteriores ya no aplican
  const conInsulina = !["2", "5"].includes(String(datos.terapia_id));
  const todos = conInsulina ? { ...limpiarParametros(anterior?.parametros_insulina), ...parametros } : parametros;
  const parametrosJson = Object.keys(todos).length ? JSON.stringify(todos) : null;
  if (hayTrat) {
    // Lo que no se vuelve a elegir se conserva del tratamiento en curso
    if (conMicro && !equipo.microinfusora_id) {
      equipo.microinfusora_id = anterior?.microinfusora_id ?? null;
      equipo.sub_microinfusora_id = anterior?.sub_microinfusora_id ?? null;
    }
    if (!equipo.monit_glucosa_id) {
      equipo.monit_glucosa_id = anterior?.monit_glucosa_id ?? null;
      equipo.sub_monit_glucosa_id = anterior?.sub_monit_glucosa_id ?? null;
    }
    // Total diario = basal + bolo; por kilo = total diario / peso de esta consulta (se recalcula aquí, no se confía en el navegador)
    const basal = parseFloat(datos.total_basal), bolo = parseFloat(datos.total_bolo);
    const hayTotales = basal >= 0 || bolo >= 0;
    const diaria = hayTotales ? (basal || 0) + (bolo || 0) : null;
    let pesoRef = peso;
    if (!(pesoRef > 0)) {
      const [[u]] = await conn.query("SELECT peso FROM consulta WHERE paciente_id = ? AND peso > 0 AND id <> ? ORDER BY fecha DESC, id DESC LIMIT 1", [pacienteId, consultaId]);
      pesoRef = parseFloat(u?.peso) || 0;
    }
    const porKilo = diaria != null && pesoRef > 0 ? diaria / pesoRef : null;
    // El tratamiento nuevo reemplaza al que estaba en curso (salvo que se capture uno más antiguo)
    await conn.query(
      `UPDATE tratamiento SET fecha_fin = ?, activo = 0
        WHERE paciente_id = ? AND activo = 1 AND fecha_fin IS NULL AND (fecha_inicio IS NULL OR fecha_inicio <= ?)`,
      [inicio, pacienteId, inicio]
    );
    const [rt] = await conn.query(
      `INSERT INTO tratamiento (paciente_id, consulta_id, terapia_id, esquema_insulina_id, dispositivo_id, fecha_inicio, activo, usuario_id,
                                total_basal, total_bolo, total_diaria, dosis_por_kilo,
                                microinfusora_id, sub_microinfusora_id, monit_glucosa_id, sub_monit_glucosa_id, parametros_insulina)
       VALUES (?,?,?,?,?,?,1,?,?,?,?,?,?,?,?,?,?)`,
      [pacienteId, consultaId, valor(datos.terapia_id), valor(datos.esquema_insulina_id),
        valor(datos.dispositivo_id), inicio, usuarioId,
        basal >= 0 ? basal : null, bolo >= 0 ? bolo : null, diaria, porKilo != null ? porKilo.toFixed(3) : null,
        equipo.microinfusora_id, equipo.sub_microinfusora_id, equipo.monit_glucosa_id, equipo.sub_monit_glucosa_id, parametrosJson]
    );
    for (const i of detalle) {
      await conn.query(
        `INSERT INTO tratamiento_insulina_detalle (tratamiento_id, insulina_id, dosis_unidades, frecuencia, momento)
         VALUES (?,?,?,?,?)`,
        [rt.insertId, i.insulina_id, valor(i.dosis_unidades), valor(i.frecuencia), valor(i.momento)]
      );
    }
  }
  // Cambiar solo el sensor no reemplaza el tratamiento: se anota en el que está en curso
  if (!hayTrat && equipo.monit_glucosa_id) {
    soloMonitor = true;
    const [u] = await conn.query(
      `UPDATE tratamiento SET monit_glucosa_id = ?, sub_monit_glucosa_id = ?
        WHERE paciente_id = ? AND activo = 1 ORDER BY id DESC LIMIT 1`,
      [equipo.monit_glucosa_id, equipo.sub_monit_glucosa_id, pacienteId]
    );
    if (!u.affectedRows) {
      await conn.query(
        `INSERT INTO tratamiento (paciente_id, consulta_id, monit_glucosa_id, sub_monit_glucosa_id, fecha_inicio, activo, usuario_id)
         VALUES (?,?,?,?,?,1,?)`,
        [pacienteId, consultaId, equipo.monit_glucosa_id, equipo.sub_monit_glucosa_id, inicio, usuarioId]
      );
    }
  }
  for (const o of orales) {
    // Mismo medicamento con nueva dosis: se cierra el registro anterior
    await conn.query(
      `UPDATE tratamiento_oral SET fecha_fin = ?, activo = 0
        WHERE paciente_id = ? AND antidiabetico_id = ? AND activo = 1 AND fecha_fin IS NULL AND (fecha_inicio IS NULL OR fecha_inicio <= ?)`,
      [o.fecha_inicio || inicio, pacienteId, o.antidiabetico_id, o.fecha_inicio || inicio]
    );
    await conn.query(
      `INSERT INTO tratamiento_oral (paciente_id, consulta_id, antidiabetico_id, dosis_mg, frecuencia, fecha_inicio, usuario_id)
       VALUES (?,?,?,?,?,?,?)`,
      [pacienteId, consultaId, o.antidiabetico_id, valor(o.dosis_mg), valor(o.frecuencia), o.fecha_inicio || inicio, usuarioId]
    );
  }
  // Lípidos, neuropatía y demás: si ya está en curso con ese nombre, no se repite
  for (const o of otros) {
    const nombre = String(o.descripcion).trim();
    const [[ya]] = await conn.query(
      "SELECT id FROM tratamiento_otx WHERE paciente_id = ? AND descripcion = ? AND activo = 1 AND fecha_fin IS NULL LIMIT 1",
      [pacienteId, nombre]
    );
    if (ya) continue;
    await conn.query(
      `INSERT INTO tratamiento_otx (paciente_id, descripcion, dosis, fecha_inicio, activo, usuario_id, fecha_captura)
       VALUES (?,?,?,?,1,?,NOW())`,
      [pacienteId, nombre, valor(o.dosis), inicio, usuarioId]
    );
  }
  return !!(hayTrat || soloMonitor || orales.length || otros.length);
}

/**
 * @param {import("mysql2/promise").PoolConnection} conn  Conexión con transacción abierta
 * @param {{pacienteId:string|number, usuarioId?:number|null, medicoCurp?:string, datos:object}} p
 */
export async function guardarHojaConsulta(conn, { pacienteId, usuarioId = null, medicoCurp = "", datos }) {
  const { fecha_consulta, visita = {}, laboratorio, tratamiento, evaluacion, educacion, estilo_vida, toxicomanias, eventos, cuestionario } = datos || {};
  if (!fecha_consulta || !FECHA_RE.test(fecha_consulta)) {
    throw errorValidacion("La fecha de la consulta es obligatoria");
  }

  const guardado = ["visita"];

  // ── Visita (signos y somatometría) ────────────────────────────────────────
  const peso = parseFloat(visita.peso), estatura = parseFloat(visita.estatura);
  const cin = parseFloat(visita.cintura), cad = parseFloat(visita.cadera);
  const imc = valor(visita.imc) ?? (peso > 0 && estatura > 0 ? (peso / (estatura * estatura)).toFixed(2) : null);
  const indice_cc = valor(visita.indice_cc) ?? (cin > 0 && cad > 0 ? (cin / cad).toFixed(2) : null);
  // ICA = cintura / estatura (ambas en cm); la estatura se guarda en metros
  const ica = valor(visita.ica) ?? (cin > 0 && estatura > 0 ? (cin / (estatura * 100)).toFixed(3) : null);

  const [rc] = await conn.query(
    `INSERT INTO consulta (
       paciente_id, medico_curp, fecha_consulta, peso, estatura, imc,
       percentil, cintura, cadera, indice_cc, pa_sistolica, pa_diastolica, usuario_id,
       ica, musculo_kg, grasa_kg, grasa_pct, grasa_visceral, perimetro_cefalico
     ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      pacienteId, medicoCurp || "", fecha_consulta,
      valor(visita.peso), valor(visita.estatura), imc,
      valor(visita.percentil), valor(visita.cintura), valor(visita.cadera), indice_cc,
      valor(visita.pa_sistolica), valor(visita.pa_diastolica), usuarioId,
      ica, valor(visita.musculo_kg), valor(visita.grasa_kg), valor(visita.grasa_pct),
      valor(visita.grasa_visceral), valor(visita.perimetro_cefalico),
    ]
  );
  const consultaId = rc.insertId;

  // ── Laboratorio ───────────────────────────────────────────────────────────
  if (hayDatos(laboratorio, LAB_COLS) || laboratorio?.otros_resultados?.length) {
    const cols = ["paciente_id", "consulta_id", "fecha_muestra", ...LAB_COLS, "usuario_id"];
    const vals = [
      pacienteId, consultaId, laboratorio.fecha_muestra || fecha_consulta,
      ...LAB_COLS.map((c) => valor(laboratorio[c])), usuarioId,
    ];
    const [rl] = await conn.query(
      `INSERT INTO laboratorio (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`, vals
    );
    // Resto de los resultados del examen escaneado (biometría, química ampliada, orina…)
    await guardarResultadosExtra(conn, {
      laboratorioId: rl.insertId, pacienteId, fecha: laboratorio.fecha_muestra || fecha_consulta,
      origen: laboratorio.laboratorio_origen, otros: laboratorio.otros_resultados,
    });
    guardado.push("laboratorio");
  }

  if (await guardarTratamiento(conn, { pacienteId, consultaId, usuarioId, peso, fecha: fecha_consulta, tratamiento })) guardado.push("tratamiento");

  // ── Evaluación de complicaciones ──────────────────────────────────────────
  if (hayDatos(evaluacion, EVAL_COLS)) {
    const cols = ["paciente_id", "consulta_id", "fecha_evaluacion", ...EVAL_COLS, "usuario_id"];
    const upd = ["consulta_id", ...EVAL_COLS].map((c) => `${c}=VALUES(${c})`).join(",");
    // La tabla tiene UNIQUE (paciente_id, fecha_evaluacion): una segunda captura el mismo día la actualiza.
    await conn.query(
      `INSERT INTO evaluacion (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})
       ON DUPLICATE KEY UPDATE ${upd}`,
      [pacienteId, consultaId, fecha_consulta, ...EVAL_COLS.map((c) => valor(evaluacion[c])), usuarioId]
    );
    guardado.push("evaluacion");
  }

  // ── Educación ─────────────────────────────────────────────────────────────
  const temas = [...new Set([...(educacion?.temas || []), educacion?.tema].map((t) => String(t ?? "").trim().slice(0, 200)).filter(Boolean))];
  for (const tema of temas) {
    await conn.query(
      `INSERT INTO educacion (paciente_id, consulta_id, fecha, tema, modalidad, duracion_min, educador, observaciones, usuario_id)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [pacienteId, consultaId, fecha_consulta, tema, valor(educacion.modalidad),
        valor(educacion.duracion_min), valor(educacion.educador), valor(educacion.observaciones), usuarioId]
    );
  }
  if (temas.length) guardado.push("educacion");

  // ── Estilo de vida ────────────────────────────────────────────────────────
  if (hayDatos(estilo_vida, ESTILO_COLS)) {
    const cols = ["paciente_id", "consulta_id", ...ESTILO_COLS, "usuario_id"];
    await conn.query(
      `INSERT INTO estilovida (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`,
      [pacienteId, consultaId, ...ESTILO_COLS.map((c) => valor(estilo_vida[c])), usuarioId]
    );
    guardado.push("estilo_vida");
  }

  // ── Toxicomanías ──────────────────────────────────────────────────────────
  // La tabla tiene UNIQUE (paciente_id): es un solo registro por paciente (como lo importado),
  // así que cada consulta lo ACTUALIZA y lo liga a la consulta más reciente.
  if (hayDatos(toxicomanias, TOX_COLS)) {
    const cols = ["paciente_id", "consulta_id", ...TOX_COLS, "usuario_id"];
    const upd = ["consulta_id", ...TOX_COLS, "usuario_id"].map((c) => `${c}=VALUES(${c})`).join(",");
    await conn.query(
      `INSERT INTO toxicomanias (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})
       ON DUPLICATE KEY UPDATE ${upd}`,
      [pacienteId, consultaId, ...TOX_COLS.map((c) => valor(toxicomanias[c])), usuarioId]
    );
    guardado.push("toxicomanias");
  }

  // ── Eventos (cada uno con la fecha en que ocurrió; por omisión la de la consulta) ──
  const evs = (eventos || []).filter((e) => !vacio(e.tipo));
  for (const e of evs) {
    await conn.query(
      `INSERT INTO evento (paciente_id, consulta_id, tipo, fecha, descripcion, gravedad, requirio_hospitalizacion,
                           eventos_semana, convulsiones, coma, perdida_conocimiento, dias_hospitalizacion, usuario_id)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [pacienteId, consultaId, e.tipo, e.fecha || fecha_consulta, valor(e.descripcion),
        GRAVEDAD_POR_TIPO[e.tipo] || null, e.requirio_hospitalizacion ? 1 : 0,
        valor(e.eventos_semana), valor(e.convulsiones), valor(e.coma), valor(e.perdida_conocimiento),
        valor(e.dias_hospitalizacion), usuarioId]
    );
  }
  const respondio = hayDatos(cuestionario, PREGUNTAS_EVENTO);
  if (respondio) {
    const cols = ["paciente_id", "consulta_id", "fecha", ...PREGUNTAS_EVENTO, "usuario_id"];
    await conn.query(
      `INSERT INTO evento_cuestionario (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`,
      [pacienteId, consultaId, fecha_consulta, ...PREGUNTAS_EVENTO.map((c) => valor(cuestionario[c])), usuarioId]
    );
  }
  if (evs.length || respondio) guardado.push("eventos");

  return { consulta_id: consultaId, guardado };
}
