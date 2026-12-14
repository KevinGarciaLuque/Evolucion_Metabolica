// Lee la "Nota de evolución CE" del Instituto Nacional de Ciencias Médicas y Nutrición Salvador Zubirán (INCMNSZ).
// Sirve para los dos usos: crear un paciente nuevo (identificación, tipo de diabetes, antecedentes) y llenar la
// consulta (medidas, laboratorio, tratamiento). NO guarda nada: devuelve lo reconocido para que se revise.
// Devuelve la misma estructura que los demás lectores (paciente, visita, lab, diagnostico, patologias, trat…).
import { ESTADOS, INSULINAS, ORALES } from "./pdfHistoriaClinicaRenaced.js";

const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const pad = (n) => String(n).padStart(2, "0");

export function detectarInstituto(texto) {
  const t = String(texto || "");
  return /INSTITUTO NACIONAL DE CIENCIAS M[ÉE]DICAS Y NUTRICI[OÓ]N/i.test(t) && /Nota de evoluci[oó]n/i.test(t);
}

/** "04/01/1992" → "1992-01-04"; "24.11.26" → "2026-11-24" */
function fechaNum(v) {
  const m = String(v || "").match(/(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})/);
  if (!m) return "";
  const a = m[3].length === 2 ? `20${m[3]}` : m[3];
  return `${a}-${pad(m[2])}-${pad(m[1])}`;
}

const PARTICULAS = new Set(["de", "del", "la", "las", "los", "y", "san", "santa", "mc", "mac", "van", "von"]);
const titulo = (s) => s.toLowerCase().replace(/(^|[\s'-])([a-záéíóúñü])/g, (_, a, b) => a + b.toUpperCase());

/** "HERNANDEZ LOPEZ, KAREN" → { ap_pat, ap_mat, nombre } */
function separarNombre(linea) {
  const [apellidos, nombre] = linea.split(",").map((x) => x.trim());
  const w = apellidos.split(/\s+/);
  let i = 0;
  while (i < w.length - 1 && PARTICULAS.has(w[i].toLowerCase())) i++;
  const pat = w.slice(0, i + 1).join(" ");
  return { ap_pat: titulo(pat), ap_mat: titulo(w.slice(i + 1).join(" ")), nombre: titulo(nombre || "") };
}

// Encabezado y pie que se repiten en cada página
const RE_RUIDO = [
  /^NEV_CE_V\d+$/, /^C[eé]dula:$/, /^Usuario:$/, /^P[aá]gina \d+\s*\/$/, /Fecha de impresi[oó]n de la nota:/, /^--\s*\d+\s+of\s+\d+\s*--$/, /^\d$/,
];

function limpiar(texto) {
  const crudas = String(texto || "").replace(/\x00/g, " ").normalize("NFC").split(/\r?\n/).map((l) => l.replace(/[ \t]+/g, " ").trim()).filter(Boolean);
  const lineas = [];
  let enCabecera = false;
  for (const l of crudas) {
    if (/^Vasco de Quiroga/i.test(l)) { enCabecera = true; continue; }
    if (enCabecera) { if (/^CURP:/i.test(l)) enCabecera = false; continue; }
    if (RE_RUIDO.some((r) => r.test(l))) continue;
    lineas.push(l);
  }
  return lineas;
}

const num = (v) => { const m = String(v ?? "").replace(",", ".").match(/-?\d+(?:\.\d+)?/); return m ? m[0] : ""; };

// ── Laboratorio: bloques por fecha ("08/06/2026", "24.11.26:") ───────────────────────────────────
const ANALITOS = [
  ["hba1c", /\b(?:HbA1c|A1c)\s+([\d.]+)/], ["glucosa_ayuno", /\bGlu(?:c)?\s+([\d.]+)/], ["creatinina", /\bCr\s+([\d.]+)/],
  ["tasa_filtracion", /\bCKD[ -]?EPI:?\s*([\d.]+)/], ["colesterol_total", /\b(?:CT|Col)\s+([\d.]+)/], ["trigliceridos", /\bTG\s+([\d.]+)/],
  ["hdl", /\bHDL\s+([\d.]+)/], ["ldl", /\bLDL\s+([\d.]+)/], ["tsh", /\bTSH\s+([\d.]+)/], ["acido_urico", /\b(?:AU|[aá]c\.? [uú]rico)\s+([\d.]+)/i],
  ["vitamina_d", /\b25\s?D\s+([\d.]+)/], ["rel_album_creat", /\bRAC\s+([\d.]+)/],
];

const RE_FECHA_LAB = /^(?:Laboratorios?(?: del)?:?\s+)?(\d{1,2}[/.]\d{1,2}[/.]\d{2,4}):?$/i;
const RE_PLAN = /^(?:An[aá]lisis y plan|Plan):/i;

function leerLaboratorio(lineas) {
  const i0 = lineas.findIndex((l) => RE_FECHA_LAB.test(l));
  if (i0 < 0) return null;
  const fin = lineas.findIndex((l, i) => i > i0 && RE_PLAN.test(l));
  const zona = lineas.slice(i0, fin > 0 ? fin : undefined);
  const bloques = [];
  for (const l of zona) {
    const m = l.match(RE_FECHA_LAB);
    if (m) bloques.push({ fecha: fechaNum(m[1]), texto: [] });
    else if (bloques.length) bloques.at(-1).texto.push(l);
  }
  bloques.sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  const b = bloques[0];
  if (!b) return null;
  const t = b.texto.join(" ");
  const valores = {};
  for (const [col, re] of ANALITOS) { const m = t.match(re); if (m && !(col in valores)) valores[col] = m[1]; }
  return Object.keys(valores).length ? { fecha: b.fecha, valores, total: bloques.length } : null;
}

// ── Tratamiento ──────────────────────────────────────────────────────────────────────────────────
function leerTratamiento(lineas, completo) {
  let i = lineas.findIndex((l) => /^Tratamiento actualizado:/i.test(l));
  if (i < 0) i = lineas.findIndex((l) => /^Tratamiento:/i.test(l));
  if (i < 0) return { trat: null, items: [] };
  const bloque = [];
  for (const l of lineas.slice(i + 1)) {
    if (/^(Signos vitales|Exploraci|Estudios|Medicamentos tomados|An[aá]lisis|Plan y|Diagn[oó]stico|Pron[oó]stico|Estad[ií]sticas|Subjetivo|Acciones|Peso\b)/i.test(l)) break;
    bloque.push(l);
  }
  // Unos médicos ponen guion en cada medicamento (y el renglón partido va sin él); otros, uno por renglón
  const conGuion = bloque.some((l) => l.startsWith("-"));
  const items = [];
  for (const l of bloque) {
    if (!conGuion || l.startsWith("-")) items.push(l.replace(/^-+\s*/, ""));
    else if (items.length) items[items.length - 1] += ` ${l}`;
  }
  const micro = /microinfusora|bomba de insulina|\b780g\b|\b670g\b|paradigm/i.test(completo);
  const t = { terapia_id: "", insulinas: [], orales: [] };
  for (const it of items) {
    const c = norm(it);
    const ins = INSULINAS.find(([re]) => re.test(c));
    const tomas = it.match(/(?<![\d.-])(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)(?![\d.-])/);   // mañana-tarde-noche
    if (ins) {
      if (!t.insulinas.some((x) => x.insulina_id === ins[1])) t.insulinas.push({
        insulina_id: ins[1], dosis_unidades: tomas ? String(tomas.slice(1).reduce((a, b) => a + Number(b), 0)) : "",
        frecuencia: micro && ins[1] === "6" ? "Microinfusora" : tomas?.[0] || "",
      });
      continue;
    }
    const ora = ORALES.find(([re]) => re.test(c));
    if (ora && !t.orales.some((x) => x.antidiabetico_id === ora[1])) {
      t.orales.push({ antidiabetico_id: ora[1], dosis_mg: num((it.match(/(\d+(?:[.,]\d+)?)\s*mg/i) || [])[1]), frecuencia: /semanal|cada 7|por semana/i.test(it) ? "Semanal" : tomas?.[0] || (/cada 24|diario/i.test(it) ? "Diario" : "") });
    }
  }
  if (!t.insulinas.length && !t.orales.length && !micro) return { trat: null, items };
  t.terapia_id = t.insulinas.length || micro ? (t.orales.length ? "3" : "1") : "2";
  if (micro) { t.esquema_insulina_id = "5"; t.dispositivo_id = "3"; }
  const fc = items.join("\n").match(/\bFC\s*1\s*:\s*(\d+)/);
  if (fc) t.parametros = { fc: [{ hora: "", valor: fc[1] }] };
  // Totales del día, solo si todas las insulinas de ese grupo traen dosis
  const total = (ids) => {
    const g = t.insulinas.filter((x) => ids.includes(x.insulina_id));
    return g.length && g.every((x) => x.dosis_unidades) ? String(g.reduce((a, x) => a + Number(x.dosis_unidades), 0)) : "";
  };
  if (!micro) { t.total_basal = total(["1", "2", "3", "4", "18"]); t.total_bolo = total(["5", "6", "7", "8", "19", "20"]); }
  return { trat: t, items };
}

// ── Antecedentes heredofamiliares de diabetes ────────────────────────────────────────────────────
const PARENTESCOS = [[/\bmadre|mama\b/, "Mamá"], [/\bpadre|papa\b/, "Papá"], [/\bhermana\b/, "Hermana"], [/\bhermano/, "Hermano"], [/\babuela/, "Abuela"], [/\babuelo/, "Abuelo"],
  [/\btias?\b/, "Tía"], [/\btios?\b/, "Tío"]];
const ORDEN = ["Mamá", "Papá", "Hermano", "Hermana", "Abuelo", "Abuela", "Tío", "Tía", "Otro"];

function leerAHF(texto) {
  const m = texto.match(/^AHF:\s*(.+)$/im);
  if (!m) return {};
  const out = {};
  for (const [tipo, re] of [["dm1", /dm\s*1|diabetes (?:mellitus )?tipo 1/i], ["dm2", /dm\s*2|diabetes (?:mellitus )?tipo 2/i]]) {
    const fam = new Set();
    for (const seg of m[1].split(",").map((x) => norm(x))) {
      if (!re.test(seg)) continue;
      for (const [r, p] of PARENTESCOS) if (r.test(seg)) { fam.add(p); break; }
    }
    if (fam.size) { out[`antec_${tipo}`] = "SI"; out[`antec_${tipo}_familiares`] = ORDEN.filter((p) => fam.has(p)).join(", "); }
  }
  return out;
}

// ── Lectura completa ─────────────────────────────────────────────────────────────────────────────
export function leerNotaInstituto(textoOriginal) {
  const lineas = limpiar(textoOriginal);
  const todo = lineas.join("\n");
  const orig = String(textoOriginal || "").replace(/\x00/g, " ");
  const r = { paciente: {}, visita: {}, lab: {}, diagnostico: {}, ago: {}, patologias: [], estilo: {}, tox: {}, trat: null, avisos: [], no_importado: [] };
  const extra = (etiqueta, valor) => { if (valor && String(valor).trim()) r.no_importado.push({ etiqueta, valor: String(valor).trim() }); };

  // Identificación (encabezado de la primera página)
  const nom = orig.split(/\r?\n/).map((l) => l.trim()).find((l) => /^[A-ZÁÉÍÓÚÑÜ' ]{2,},\s*[A-ZÁÉÍÓÚÑÜ' ]{2,}$/.test(l));
  if (nom) Object.assign(r.paciente, separarNombre(nom));
  const sexo = (orig.match(/^(MUJER|HOMBRE)\s*$/m) || [])[1];
  if (sexo) r.paciente.sexo = sexo === "MUJER" ? "F" : "M";
  const fn = fechaNum((orig.match(/Fecha Nacimiento:\s*([\d/]+)/i) || [])[1]);
  if (fn) r.paciente.fecha_nacimiento = fn;
  const curp = (orig.match(/CURP:\s*([A-Z0-9]{18})/i) || [])[1];
  if (curp) r.paciente.curp = curp.toUpperCase();
  const tel = (todo.match(/N[uú]mero de contacto:\s*([\d\s-]{8,})/i) || [])[1];
  if (tel) r.paciente.telefonos = tel.replace(/\D/g, "");
  const res = (todo.match(/^Residencia:\s*(.+)$/im) || [])[1];
  if (res) {
    const n = norm(res).replace(/[^a-z ]/g, "").trim();
    const clave = ESTADOS[n] ? n : Object.keys(ESTADOS).sort((a, b) => b.length - a.length).find((k) => n.includes(k));
    if (clave) r.paciente.estado_residencia = ESTADOS[clave]; else extra("Residencia", res);
  }
  extra("Ocupación", (todo.match(/^Ocupaci[oó]n:\s*(.+)$/im) || [])[1]?.replace(/\.$/, ""));
  extra("Alergias", (todo.match(/^Alergias:\s*(.+)$/im) || [])[1]?.replace(/\.$/, ""));

  // Fecha de la consulta
  const fc = fechaNum((orig.match(/(\d{1,2}\/\d{1,2}\/\d{4})\s+\d{1,2}:\d{2}\s+Fecha de elaboraci[oó]n/i) || orig.match(/(\d{1,2}\/\d{1,2}\/\d{4})\s+\d{1,2}:\d{2}[\s\S]{0,6}Fecha de elaboraci/i) || [])[1]);
  if (fc) r.fecha_consulta = fc;

  // Diagnósticos de los antecedentes ("Diagnósticos:" + lista numerada)
  const iDx = lineas.findIndex((l) => /^Diagn[oó]sticos:$/i.test(l));
  const lista = [];
  if (iDx >= 0) {
    for (const l of lineas.slice(iDx + 1)) {
      const m = l.match(/^(\d{1,2})\.(?!\d)\s*(.+)$/);
      if (m) lista.push({ texto: m[2], detalle: [] });
      else if (lista.length) { if (/^(Tratamiento|Signos vitales|Estad[ií]sticas)/i.test(l)) break; lista.at(-1).detalle.push(l); }
    }
  }
  for (const d of lista) {
    const n = norm(d.texto);
    const anio = (d.texto.match(/\b(19|20)\d{2}\b/) || [])[0];
    if (/diabetes|^dm\b|\blada\b|\bmody\b/.test(n)) {
      // LADA y MODY se registran como "otro tipo" (4) con su subtipo
      const otra = /\blada\b/.test(n) ? "2" : /\bmody\b/.test(n) ? "1" : "";
      if (otra) r.diagnostico.tipo_diabetes_otra_id = otra;
      r.diagnostico.tipo_diabetes_id = otra ? "4" : /gestacional/.test(n) ? "3" : /(tipo|dm)\s*2/.test(n) ? "2" : /(tipo|dm)\s*1/.test(n) ? "1" : "";
      if (!r.diagnostico.tipo_diabetes_id) delete r.diagnostico.tipo_diabetes_id;
      if (anio) { r.diagnostico.fecha_approx = 1; r.diagnostico.fecha_approx_anio = anio; }
    } else {
      const base = d.texto.replace(/\(.*?\)/g, "").trim();
      const nombre = /hipotiroid|tiroiditis/.test(n) ? "HIPOTIROIDISMO" : /sjogren/.test(n) ? "SÍNDROME DE SJÖGREN" : base.toUpperCase();
      if (!r.patologias.some((p) => p.nombre === nombre)) r.patologias.push({ nombre, fecha_dx: "", activa: 1, observaciones: [d.texto.match(/\((.*?)\)/)?.[1], ...d.detalle].filter(Boolean).join(" · ").slice(0, 300) });
    }
  }
  if (!r.diagnostico.tipo_diabetes_id) {
    const t = (todo.match(/DIABETES MELLITUS TIPO (\d)/i) || [])[1];
    if (t) r.diagnostico.tipo_diabetes_id = t;
  }
  const codigo = (todo.match(/DIABETES MELLITUS TIPO (\d)/i) || [])[1];
  if (r.diagnostico.tipo_diabetes_otra_id && codigo) {
    r.avisos.push(`El código de la nota dice «diabetes tipo ${codigo}», pero el médico anota ${r.diagnostico.tipo_diabetes_otra_id === "2" ? "LADA" : "MODY"}: se tomó esto último. Verifícalo.`);
  }
  Object.assign(r.diagnostico, leerAHF(todo));

  // Complicaciones: no se importan solas (se capturan en Comorbilidades)
  const comps = [];
  if (/Nefropat[ií]a diab/i.test(todo)) comps.push("Nefropatía");
  if (/Retinopat[ií]a diab[eé]tica (?:no|leve|moder|sever|prolif)/i.test(todo)) comps.push("Retinopatía");
  if (/^-?\s*Neuropat[ií]a:\s*(?!negad|no\b)\S/im.test(todo)) comps.push("Neuropatía");
  if (comps.length) r.avisos.push(`La nota reporta complicaciones (${comps.join(", ")}): captúralas en Comorbilidades, no se importan solas.`);
  extra("Complicaciones agudas", (todo.match(/^Complicaciones agudas:\s*([\s\S]*?)(?=\n-|\nComplicaciones)/im) || [])[1]?.replace(/\n/g, " "));

  // Medidas y signos vitales
  const iPeso = lineas.findIndex((l) => /^Peso:?\s+\d/i.test(l));
  let sv = iPeso >= 0 ? lineas[iPeso] : "";
  if (iPeso >= 0 && /^(TA|FC)\b/i.test(lineas[iPeso + 1] || "")) sv += ` ${lineas[iPeso + 1]}`;
  const peso = (sv.match(/^Peso:?\s+([\d.,]+)/i) || [])[1]; if (peso) r.visita.peso = num(peso);
  const talla = sv.match(/Talla:?\s+([\d.,]+)\s*(cm|mts?|m)?\b/i);
  if (talla) { let t = parseFloat(num(talla[1])); if (t && (t < 3)) t = Math.round(t * 100); if (t) r.visita.estatura = String(t); }
  const ta = sv.match(/\bTA:?\s+(\d{2,3})\s*\/\s*(\d{2,3})/i); if (ta) { r.visita.pa_sistolica = ta[1]; r.visita.pa_diastolica = ta[2]; }
  const cin = (todo.match(/^Cintura:\s*([\d.,]+)/im) || [])[1]; if (cin) r.visita.cintura = num(cin);
  const cad = (todo.match(/^Cadera:\s*([\d.,]+)/im) || [])[1]; if (cad) r.visita.cadera = num(cad);
  const vit = [["FC", /FC\s+(\d+)/i, "lpm"], ["FR", /FR\s+(\d+)/i, "rpm"], ["SatO2", /(?:SatO2|SPO2)\s+(\d+)/i, "%"]].map(([k, re, u]) => { const m = sv.match(re); return m ? `${k} ${m[1]} ${u}` : ""; }).filter(Boolean).join(" · ");
  extra("Signos vitales (sin campo en la hoja)", vit);
  extra("Exploración física", (todo.match(/^(Alerta, orientad[\s\S]*?)(?=\n\d{1,2}[/.]\d{1,2}[/.]\d{2,4}:?\n)/im) || [])[1]?.replace(/\n/g, " "));
  extra("Subjetivo", (todo.match(/^Subjetivo:\s*(.+)$/im) || [])[1]);

  // Laboratorio (el bloque más reciente)
  const lab = leerLaboratorio(lineas);
  if (lab) {
    r.lab = { ...lab.valores, fecha_muestra: lab.fecha };
    if (r.lab.glucosa_ayuno) r.avisos.push("La nota no dice si la glucosa fue en ayuno: se puso en «Glucosa en ayuno». Corrígela si fue al azar.");
    r.avisos.push(`Laboratorio: se tomaron los valores del ${lab.fecha}. La nota trae ${lab.total} fecha${lab.total === 1 ? "" : "s"} de laboratorio; las anteriores ya deben estar en el expediente.`);
  }

  // Tratamiento
  const tr = leerTratamiento(lineas, todo);
  if (tr.trat) r.trat = tr.trat;
  if (tr.items.length) extra("Tratamiento actual completo (nota)", tr.items.join(" · "));

  // Monitoreo continuo / microinfusora
  const iEst = lineas.findIndex((l) => /^Estad[ií]sticas Minimed/i.test(l));
  if (iEst >= 0) {
    const b = lineas.slice(iEst, iEst + 20).join(" | ");
    const g = (re) => (b.match(re) || [])[1];
    const partes = [g(/SmartGuard\s+(\d+)%/) && `SmartGuard ${g(/SmartGuard\s+(\d+)%/)}%`, g(/Uso del sensor\s+(\d+)%/) && `sensor ${g(/Uso del sensor\s+(\d+)%/)}%`,
      g(/Promedio SG[^|]*?(\d+)\s*mg/) && `promedio ${g(/Promedio SG[^|]*?(\d+)\s*mg/)} mg/dL`, g(/ICG\s+([\d.]+)%/) && `GMI ${g(/ICG\s+([\d.]+)%/)}%`,
      g(/Coeficiente de variaci[oó]n\s+([\d.]+)%/) && `CV ${g(/Coeficiente de variaci[oó]n\s+([\d.]+)%/)}%`, g(/Dosis diaria total\s+([\d.]+)/) && `dosis diaria ${g(/Dosis diaria total\s+([\d.]+)/)} U`].filter(Boolean);
    extra("Estadísticas de la microinfusora", partes.join(" · "));
  }

  // Análisis y plan
  const iAp = lineas.findIndex((l) => RE_PLAN.test(l));
  if (iAp >= 0) {
    const fin = lineas.findIndex((l, i) => i > iAp && /^Tratamiento actualizado:/i.test(l));
    const txt = lineas.slice(iAp, fin > iAp ? fin : iAp + 12).join(" ").replace(RE_PLAN, "").trim();
    extra("Análisis y plan", txt);
    if (r.diagnostico.tipo_diabetes_id === "1" && /diabetes tipo 2/i.test(txt)) r.avisos.push("La nota dice «diabetes tipo 1» en los diagnósticos pero «tipo 2» en el análisis: se tomó tipo 1. Verifícalo.");
  }

  r.cabecera = `Paciente: ${nom ? `${r.paciente.nombre} ${r.paciente.ap_pat} ${r.paciente.ap_mat}` : ""}`;
  r.titulo = `Nota de evolución${r.fecha_consulta ? ` · ${r.fecha_consulta}` : ""}`;
  r.tipo_documento = "nota_evolucion";
  return r;
}
