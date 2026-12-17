// Corregir una consulta ya guardada.
//
// Regla principal: solo se toca lo que se envía (las secciones que se modificaron en pantalla).
// Los registros se actualizan en su lugar; no se vuelve a "guardar" la consulta, porque eso
// duplicaría filas y daría por terminados tratamientos anteriores.
import { armarHistorial } from "./historialConsultas.js";
import { guardarResultadosExtra } from "./resultadosLab.js";
import { limpiarParametros } from "./parametrosInsulina.js";
import { guardarTratamiento, LAB_COLS, EVAL_COLS, ESTILO_COLS } from "./hojaConsulta.js";

const vacio = (v) => v === undefined || v === null || String(v).trim() === "";
const valor = (v) => (vacio(v) ? null : v);
const texto = (v) => (vacio(v) ? "" : String(v));
const numero = (v) => (vacio(v) ? "" : String(parseFloat(v)));
const dia = (v) => (v ? String(v).slice(0, 10) : "");
const SINO_EVENTO = ["hipo_leve", "hipo_nivel1", "hipo_nivel2", "hipo_inadvertida", "hipo_severa", "glucagon_disp", "glucagon_uso", "cetoacidosis", "hospitalizacion"];
const TOX_COLS = ["tabaco", "tabaco_frecuencia", "tabaco_cantidad", "tabaco_anios", "alcohol", "alcohol_frecuencia", "alcohol_cantidad", "vape", "vape_frecuencia", "vape_cantidad", "drogas", "observaciones"];
const VISITA_COLS = ["peso", "estatura", "imc", "percentil", "cintura", "cadera", "indice_cc", "pa_sistolica", "pa_diastolica", "ica", "musculo_kg", "grasa_kg", "grasa_pct", "grasa_visceral", "perimetro_cefalico"];

const error = (status, mensaje) => Object.assign(new Error(mensaje), { status });

/** Los registros de esa visita que pertenecen a esta consulta (o no tienen consulta: datos anteriores). */
async function cargar(db, pacienteId, consultaId) {
  const [[c]] = await db.query("SELECT * FROM consulta WHERE id = ? AND paciente_id = ?", [consultaId, pacienteId]);
  if (!c) throw error(404, "La consulta no existe");
  const fecha = dia(c.fecha_consulta);
  const visita = (await armarHistorial(db, pacienteId)).find((v) => v.fecha === fecha);
  const propios = (filas) => (filas || []).filter((x) => x.consulta_id == null || String(x.consulta_id) === String(consultaId));
  const masReciente = (filas) => [...filas].sort((a, b) => (b.consulta_id != null) - (a.consulta_id != null) || b.id - a.id)[0] || null;
  const trats = propios(visita.tratamiento);
  const principal = masReciente(trats.filter((t) => t.tipo === "principal"));
  let insulinas = [];
  if (principal) [insulinas] = await db.query("SELECT * FROM tratamiento_insulina_detalle WHERE tratamiento_id = ? ORDER BY id", [principal.id]);
  return {
    consulta: c, fecha,
    lab: masReciente(propios(visita.laboratorio)),
    principal, insulinas,
    orales: trats.filter((t) => t.tipo === "oral"),
    evalu: masReciente(propios(visita.evaluacion)),
    educacion: propios(visita.educacion),
    estilo: masReciente(propios(visita.estilo_vida)),
    eventos: propios(visita.eventos),
    cuestionario: propios(visita.cuestionario),
  };
}

/** ¿Puede corregirla? La registró (como usuario o como médico) o es administrador. */
export function puedeEditar(consulta, { usuario, medicoCurp, soloLectura }) {
  if (!consulta || soloLectura) return false;
  if (usuario?.super_admin || [1, 6].includes(usuario?.perfil_id)) return true;
  return (usuario?.id != null && consulta.usuario_id === usuario.id) || (!!medicoCurp && consulta.medico_curp === medicoCurp);
}

/** La consulta en la forma que usa la pantalla de captura. */
export async function cargarParaEditar(db, pacienteId, consultaId) {
  const d = await cargar(db, pacienteId, consultaId);
  const c = d.consulta;
  const f = {
    visita: {
      peso: numero(c.peso), estatura: c.estatura ? String(Math.round(parseFloat(c.estatura) * 1000) / 10) : "",
      cintura: numero(c.cintura), cadera: numero(c.cadera), musculo_kg: numero(c.musculo_kg), grasa_kg: numero(c.grasa_kg),
      grasa_pct: numero(c.grasa_pct), grasa_visceral: numero(c.grasa_visceral), perimetro_cefalico: numero(c.perimetro_cefalico),
      pa_sistolica: texto(c.pa_sistolica), pa_diastolica: texto(c.pa_diastolica), percentil: texto(c.percentil),
    },
  };
  if (d.lab) {
    f.lab = Object.fromEntries(LAB_COLS.filter((k) => k in d.lab).map((k) => [k, k === "observaciones" || k === "archivo_pdf" ? texto(d.lab[k]) : numero(d.lab[k])]));
    f.lab.fecha_muestra = dia(d.lab.fecha_muestra) !== d.fecha ? dia(d.lab.fecha_muestra) : "";
    if (!f.lab.archivo_pdf) delete f.lab.archivo_pdf;
  }
  const t = d.principal;
  if (t || d.orales.length) {
    f.trat = {
      fecha_inicio: dia(t?.fecha_inicio), terapia_id: texto(t?.terapia_id), esquema_insulina_id: texto(t?.esquema_insulina_id),
      dispositivo_id: texto(t?.dispositivo_id), microinfusora_id: texto(t?.microinfusora_id), sub_microinfusora_id: texto(t?.sub_microinfusora_id),
      monit_glucosa_id: texto(t?.monit_glucosa_id), sub_monit_glucosa_id: texto(t?.sub_monit_glucosa_id),
      parametros: limpiarParametros(t?.parametros_insulina), total_basal: numero(t?.total_basal), total_bolo: numero(t?.total_bolo),
      insulinas: d.insulinas.length
        ? d.insulinas.map((i) => ({ insulina_id: texto(i.insulina_id), dosis_unidades: numero(i.dosis_unidades), frecuencia: texto(i.frecuencia) }))
        : [{ insulina_id: "", dosis_unidades: "", frecuencia: "" }],
      orales: d.orales.map((o) => ({ id: o.id, antidiabetico_id: texto(o.antidiabetico_id), dosis_mg: numero(o.dosis_mg), frecuencia: texto(o.frecuencia) })),
      otros: [],
    };
  }
  if (d.evalu) f.evalu = Object.fromEntries(EVAL_COLS.map((k) => [k, texto(d.evalu[k])]));
  if (d.educacion.length) {
    const e = d.educacion[0];
    f.edu = {
      temas: [...new Set(d.educacion.map((x) => x.tema).filter(Boolean))], otro_tema: "",
      modalidad: texto(e.modalidad), duracion_min: texto(e.duracion_min), educador: texto(e.educador), observaciones: texto(e.observaciones),
    };
  }
  if (d.estilo) f.estilo = Object.fromEntries(ESTILO_COLS.map((k) => [k, texto(d.estilo[k])]));
  if (d.eventos.length || d.cuestionario.length) f.agudos = agudosDe(d);
  return { fecha: d.fecha, medico_curp: c.medico_curp || "", f };
}

/** Respuestas del cuestionario de eventos a partir de lo guardado. */
function agudosDe({ eventos, cuestionario }) {
  const a = {};
  const q = cuestionario[0];
  for (const k of SINO_EVENTO) a[k] = texto(q?.[k]);
  const ev = (tipo) => eventos.find((e) => e.tipo === tipo);
  const marcar = (campo, e) => { if (e) a[campo] = "SI"; return e; };
  const leve = marcar("hipo_leve", ev("HIPOGLUCEMIA_LEVE"));
  a.eventos_semana = texto(leve?.eventos_semana);
  marcar("hipo_nivel1", ev("HIPOGLUCEMIA_NIVEL1"));
  marcar("hipo_nivel2", ev("HIPOGLUCEMIA_NIVEL2"));
  marcar("hipo_inadvertida", ev("HIPOGLUCEMIA_INADVERTIDA"));
  const severa = marcar("hipo_severa", ev("HIPOGLUCEMIA_SEVERA"));
  Object.assign(a, { severa_fecha: dia(severa?.fecha), severa_causa: texto(severa?.descripcion), convulsiones: texto(severa?.convulsiones), coma: texto(severa?.coma), perdida_conocimiento: texto(severa?.perdida_conocimiento) });
  a.glucagon_fecha = dia(marcar("glucagon_uso", ev("USO_GLUCAGON"))?.fecha);
  const ceto = marcar("cetoacidosis", ev("CETOACIDOSIS"));
  Object.assign(a, { ceto_fecha: dia(ceto?.fecha), ceto_causa: texto(ceto?.descripcion) });
  const hosp = marcar("hospitalizacion", ev("HOSPITALIZACION"));
  Object.assign(a, { hosp_fecha: dia(hosp?.fecha), hosp_dias: texto(hosp?.dias_hospitalizacion), hosp_causa: texto(hosp?.descripcion) });
  return a;
}

const actualizar = async (conn, tabla, id, datos) => {
  const cols = Object.keys(datos);
  if (!cols.length) return;
  await conn.query(`UPDATE \`${tabla}\` SET ${cols.map((c) => `\`${c}\` = ?`).join(", ")} WHERE id = ?`, [...cols.map((c) => datos[c]), id]);
};
const insertar = async (conn, tabla, datos) => {
  const cols = Object.keys(datos);
  const [r] = await conn.query(`INSERT INTO \`${tabla}\` (${cols.map((c) => `\`${c}\``).join(",")}) VALUES (${cols.map(() => "?").join(",")})`, cols.map((c) => datos[c]));
  return r.insertId;
};
/** Solo las columnas que llegaron: lo que la pantalla no maneja se conserva. */
const soloEnviadas = (obj, cols) => Object.fromEntries(cols.filter((c) => c in obj).map((c) => [c, valor(obj[c])]));
const hayAlgo = (obj) => Object.values(obj).some((v) => v !== null);

/**
 * @param {import("mysql2/promise").PoolConnection} conn  Conexión con transacción abierta
 * `datos` trae la fecha y, solo de las secciones modificadas, su contenido.
 */
export async function actualizarConsulta(conn, { pacienteId, consultaId, usuarioId = null, medicoCurp, datos }) {
  const fecha = datos?.fecha_consulta;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha || "")) throw error(400, "La fecha de la consulta es obligatoria");
  const antes = await cargar(conn, pacienteId, consultaId);
  await insertar(conn, "consulta_edicion", { consulta_id: consultaId, paciente_id: pacienteId, usuario_id: usuarioId, antes: JSON.stringify(antes) });

  const c = antes.consulta;
  const cambiaFecha = fecha !== antes.fecha;
  const liga = { consulta_id: consultaId }; // los datos anteriores sin liga quedan ligados a su consulta
  const base = { paciente_id: pacienteId, consulta_id: consultaId, usuario_id: usuarioId };
  // La fecha de un registro se mueve con la consulta solo si era la misma
  const mover = (fila, col) => (cambiaFecha && dia(fila[col]) === antes.fecha ? { [col]: fecha } : {});
  const { visita, laboratorio, tratamiento, evaluacion, educacion, estilo_vida, toxicomanias, eventos, cuestionario } = datos;

  // ── Visita ──
  const cambios = { fecha_consulta: fecha, editado_por: usuarioId, editado_en: new Date() };
  if (medicoCurp !== undefined) cambios.medico_curp = medicoCurp || "";
  if (visita) Object.assign(cambios, soloEnviadas(visita, VISITA_COLS));
  await actualizar(conn, "consulta", consultaId, cambios);
  const peso = parseFloat(visita ? visita.peso : c.peso);

  // ── Laboratorio ──
  const lab = antes.lab;
  if (laboratorio) {
    const cols = soloEnviadas(laboratorio, LAB_COLS);
    const muestra = laboratorio.fecha_muestra || fecha;
    let labId = lab?.id;
    if (lab) await actualizar(conn, "laboratorio", lab.id, { ...cols, fecha_muestra: muestra, ...liga });
    else if (hayAlgo(cols) || laboratorio.otros_resultados?.length) labId = await insertar(conn, "laboratorio", { ...base, fecha_muestra: muestra, ...cols });
    if (labId && laboratorio.otros_resultados?.length) {
      await guardarResultadosExtra(conn, { laboratorioId: labId, pacienteId, fecha: muestra, origen: laboratorio.laboratorio_origen, otros: laboratorio.otros_resultados });
    }
  } else if (lab) await actualizar(conn, "laboratorio", lab.id, { ...liga, ...mover(lab, "fecha_muestra") });

  // ── Tratamiento ──
  const t = antes.principal;
  if (tratamiento) await editarTratamiento(conn, { pacienteId, consultaId, usuarioId, peso, fecha, antes, tratamiento });
  else {
    if (t) await actualizar(conn, "tratamiento", t.id, { ...liga, ...mover(t, "fecha_inicio") });
    if (t && mover(t, "fecha_inicio").fecha_inicio) await moverFin(conn, pacienteId, t.id, antes.fecha, fecha);
    for (const o of antes.orales) await actualizar(conn, "tratamiento_oral", o.id, { ...liga, ...mover(o, "fecha_inicio") });
  }

  // ── Complicaciones ──
  const ev = antes.evalu;
  if (evaluacion) {
    const cols = soloEnviadas(evaluacion, EVAL_COLS);
    if (ev) await actualizar(conn, "evaluacion", ev.id, { ...cols, fecha_evaluacion: fecha, ...liga });
    else if (hayAlgo(cols)) await insertar(conn, "evaluacion", { ...base, fecha_evaluacion: fecha, ...cols });
  } else if (ev) await actualizar(conn, "evaluacion", ev.id, { ...liga, ...mover(ev, "fecha_evaluacion") });

  // ── Educación: una fila por tema; se reemplazan las de esta consulta ──
  if (educacion) {
    const previas = antes.educacion;
    if (previas.length) await conn.query("DELETE FROM educacion WHERE id IN (?)", [previas.map((x) => x.id)]);
    const temas = [...new Set((educacion.temas || []).map((x) => String(x ?? "").trim().slice(0, 200)).filter(Boolean))];
    for (const tema of temas) {
      await insertar(conn, "educacion", {
        ...base, usuario_id: previas[0]?.usuario_id ?? usuarioId, fecha, tema, modalidad: valor(educacion.modalidad),
        duracion_min: valor(educacion.duracion_min), educador: valor(educacion.educador), observaciones: valor(educacion.observaciones),
      });
    }
  } else for (const x of antes.educacion) await actualizar(conn, "educacion", x.id, { ...liga, ...mover(x, "fecha") });

  // ── Estilo de vida ──
  if (estilo_vida) {
    const cols = soloEnviadas(estilo_vida, ESTILO_COLS);
    if (antes.estilo) await actualizar(conn, "estilovida", antes.estilo.id, cols);
    else if (hayAlgo(cols)) await insertar(conn, "estilovida", { ...base, ...cols });
  }

  // ── Toxicomanías: un solo registro por paciente; se corrige sin cambiar a qué consulta está ligado ──
  if (toxicomanias) {
    const cols = soloEnviadas(toxicomanias, TOX_COLS);
    const [[tox]] = await conn.query("SELECT id FROM toxicomanias WHERE paciente_id = ?", [pacienteId]);
    if (tox) await actualizar(conn, "toxicomanias", tox.id, cols);
    else if (hayAlgo(cols)) await insertar(conn, "toxicomanias", { ...base, ...cols });
  }

  // ── Eventos agudos ──
  if (eventos || cuestionario) {
    if (antes.eventos.length) await conn.query("DELETE FROM evento WHERE id IN (?)", [antes.eventos.map((x) => x.id)]);
    if (antes.cuestionario.length) await conn.query("DELETE FROM evento_cuestionario WHERE id IN (?)", [antes.cuestionario.map((x) => x.id)]);
    const gravedad = { HIPOGLUCEMIA_LEVE: "LEVE", HIPOGLUCEMIA_NIVEL1: "NIVEL 1", HIPOGLUCEMIA_NIVEL2: "NIVEL 2", HIPOGLUCEMIA_INADVERTIDA: "INADVERTIDA" };
    for (const e of (eventos || []).filter((x) => !vacio(x.tipo))) {
      await insertar(conn, "evento", {
        ...base, tipo: e.tipo, fecha: e.fecha || fecha, descripcion: valor(e.descripcion), gravedad: gravedad[e.tipo] || null,
        requirio_hospitalizacion: e.requirio_hospitalizacion ? 1 : 0, eventos_semana: valor(e.eventos_semana), convulsiones: valor(e.convulsiones),
        coma: valor(e.coma), perdida_conocimiento: valor(e.perdida_conocimiento), dias_hospitalizacion: valor(e.dias_hospitalizacion),
      });
    }
    const resp = soloEnviadas(cuestionario || {}, SINO_EVENTO);
    if (hayAlgo(resp)) await insertar(conn, "evento_cuestionario", { ...base, fecha, ...resp });
  } else {
    for (const x of antes.eventos) await actualizar(conn, "evento", x.id, { ...liga, ...mover(x, "fecha") });
    for (const x of antes.cuestionario) await actualizar(conn, "evento_cuestionario", x.id, { ...liga, ...mover(x, "fecha") });
  }

  return { consulta_id: Number(consultaId) };
}

/** El tratamiento anterior terminaba cuando empezaba este: si se mueve el inicio, se mueve ese fin. */
const moverFin = (conn, pacienteId, tratId, de, a) =>
  conn.query("UPDATE tratamiento SET fecha_fin = ? WHERE paciente_id = ? AND id <> ? AND activo = 0 AND fecha_fin = ?", [a, pacienteId, tratId, de]);

async function editarTratamiento(conn, { pacienteId, consultaId, usuarioId, peso, fecha, antes, tratamiento }) {
  const t = antes.principal;
  const orales = (tratamiento.orales || []).filter((o) => !vacio(o.antidiabetico_id));
  const conocidos = new Set(antes.orales.map((o) => o.id));
  const nuevos = orales.filter((o) => !conocidos.has(o.id));

  // Orales de esta consulta: se corrigen o se quitan los que ya estaban
  for (const previo of antes.orales) {
    const o = orales.find((x) => x.id === previo.id);
    if (!o) { await conn.query("DELETE FROM tratamiento_oral WHERE id = ?", [previo.id]); continue; }
    await actualizar(conn, "tratamiento_oral", previo.id, {
      antidiabetico_id: o.antidiabetico_id, dosis_mg: valor(o.dosis_mg), frecuencia: valor(o.frecuencia), consulta_id: consultaId,
      ...(dia(previo.fecha_inicio) === antes.fecha ? { fecha_inicio: fecha } : {}),
    });
  }

  if (!t) {
    // La consulta no tenía tratamiento: se agrega como en una consulta nueva
    await guardarTratamiento(conn, { pacienteId, consultaId, usuarioId, peso, fecha, tratamiento: { ...tratamiento, orales: nuevos } });
    return;
  }

  const basal = parseFloat(tratamiento.total_basal), bolo = parseFloat(tratamiento.total_bolo);
  const diaria = basal >= 0 || bolo >= 0 ? (basal || 0) + (bolo || 0) : null;
  const conMicro = String(tratamiento.dispositivo_id) === "3";
  const parametros = limpiarParametros(tratamiento.parametros);
  let inicio = tratamiento.fecha_inicio || dia(t.fecha_inicio) || fecha;
  if (inicio === antes.fecha) inicio = fecha;
  await actualizar(conn, "tratamiento", t.id, {
    consulta_id: consultaId, fecha_inicio: inicio,
    terapia_id: valor(tratamiento.terapia_id), esquema_insulina_id: valor(tratamiento.esquema_insulina_id), dispositivo_id: valor(tratamiento.dispositivo_id),
    microinfusora_id: conMicro ? valor(tratamiento.microinfusora_id) : null, sub_microinfusora_id: conMicro ? valor(tratamiento.sub_microinfusora_id) : null,
    monit_glucosa_id: valor(tratamiento.monit_glucosa_id), sub_monit_glucosa_id: valor(tratamiento.sub_monit_glucosa_id),
    total_basal: basal >= 0 ? basal : null, total_bolo: bolo >= 0 ? bolo : null, total_diaria: diaria,
    dosis_por_kilo: diaria != null && peso > 0 ? (diaria / peso).toFixed(3) : t.dosis_por_kilo,
    parametros_insulina: Object.keys(parametros).length ? JSON.stringify(parametros) : null,
  });
  if (dia(t.fecha_inicio) && inicio !== dia(t.fecha_inicio)) await moverFin(conn, pacienteId, t.id, dia(t.fecha_inicio), inicio);

  const insulinas = (tratamiento.insulinas || []).filter((i) => !vacio(i.insulina_id));
  await conn.query("DELETE FROM tratamiento_insulina_detalle WHERE tratamiento_id = ?", [t.id]);
  for (const i of insulinas) {
    const momento = antes.insulinas.find((x) => String(x.insulina_id) === String(i.insulina_id))?.momento ?? null;
    await insertar(conn, "tratamiento_insulina_detalle", { tratamiento_id: t.id, insulina_id: i.insulina_id, dosis_unidades: valor(i.dosis_unidades), frecuencia: valor(i.frecuencia), momento });
  }

  // Orales nuevos y otros medicamentos agregados al corregir
  if (nuevos.length || tratamiento.otros?.length) {
    await guardarTratamiento(conn, { pacienteId, consultaId, usuarioId, peso, fecha, tratamiento: { orales: nuevos, otros: tratamiento.otros, fecha_inicio: inicio } });
  }
}
