import { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from "react";
import { LuScanText } from "react-icons/lu";
import { llenarVacios, resumen } from "../utils/historiaClinica";
import AnalizandoOverlay, { conAnimacion, ANALISIS_LABORATORIO } from "../../../../shared/components/AnalizandoOverlay";
import { hoyISO } from "../../../../shared/utils/zonaHoraria";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FiActivity, FiDroplet, FiHeart, FiShield, FiBookOpen, FiCalendar, FiCheck, FiPlus, FiX, FiSun, FiWind, FiAlertTriangle,
} from "react-icons/fi";
import SeccionAcordeon from "./SeccionAcordeon";
import { escanearExamenPDF, createHojaConsulta, getConsultas, getTratamiento, getToxicomanias, getMedicoActual } from "../api/renacedApi";

const C = { violet: "#6366f1", green: "#22c55e", slate: "#64748b" };

const TERAPIAS = [["1", "Dieta y ejercicio"], ["2", "Oral"], ["3", "Insulina"], ["4", "Insulina+Oral"], ["5", "Otra"]];
const ESQUEMAS = [["1", "Tradicional"], ["2", "Premezcla"], ["3", "Basal"], ["4", "Basal-Bolo"], ["5", "Microinfusora"]];
const DISPOSITIVOS = [["1", "Jeringa"], ["2", "Pluma"], ["3", "Microinfusora"], ["4", "Otro"]];
const INSULINAS = [["1", "NPH"], ["2", "Glargina"], ["3", "Detemir"], ["4", "Degludec"], ["5", "Rápida"], ["6", "Lispro"], ["7", "Aspart"], ["8", "Glulisina"], ["14", "Glargina U300"], ["15", "FiAsp"]];
const ORALES = [["1", "Metformina"], ["2", "Sulfonilureas"], ["7", "Análogos GLP-1"], ["8", "Inhibidores DPP-4"], ["9", "Inhibidores SGLT2"], ["5", "Glitazonas"], ["10", "Otro"]];

export const LAB_CAMPOS = [
  ["HbA1c (%)", "hba1c", "0.01"], ["Glucosa en ayuno", "glucosa_ayuno", "0.1"], ["Glucosa postprandial", "glucosa_postprandial", "0.1"],
  ["Colesterol total", "colesterol_total", "0.1"], ["HDL (mg/dl)", "hdl", "0.1"], ["LDL (mg/dl)", "ldl", "0.1"],
  ["Triglicéridos", "trigliceridos", "0.1"], ["Creatinina (mg/dl)", "creatinina", "0.001"], ["TFG (ml/min)", "tasa_filtracion", "0.1"],
  ["Microalbuminuria", "microalbuminuria", "0.1"], ["TSH (µUI/ml)", "tsh", "0.001"], ["Péptido C (ng/ml)", "c_peptido", "0.001"],
  ["Anti-GAD (nmol/L)", "anti_gad", "0.01"], ["Anti-IA2 (nmol/L)", "anti_ia2", "0.01"],
  ["Glucosa al azar (mg/dl)", "glucosa_azar", "0.1"], ["Péptido C al azar (ng/ml)", "peptido_c_azar", "0.001"],
  ["25-OH Vitamina D (ng/ml)", "vitamina_d", "0.01"], ["Ácido úrico (mg/dl)", "acido_urico", "0.001"],
  ["Anti-Insulina (nmol/L)", "anti_insulina", "0.01"], ["Anti-Islotes (nmol/L)", "anti_islotes", "0.01"],
  ["Anti-ZnT8 (nmol/L)", "anti_zct8", "0.01"], ["Anti-TPO (UI/ml)", "anti_tpo", "0.1"],
  ["Creatinina urinaria (mg/dl)", "creatinina_urinaria", "0.01"], ["Relación Alb/Creat (mg/g)", "rel_album_creat", "0.01"],
  ["Volumen urinario (ml)", "volumen_urinario", "0.01"],
];

const hoy = () => hoyISO();
const lleno = (v) => v !== undefined && v !== null && String(v).trim() !== "";

const INIT = {
  visita: { peso: "", estatura: "", cintura: "", cadera: "", musculo_kg: "", grasa_kg: "", grasa_pct: "", grasa_visceral: "", perimetro_cefalico: "", pa_sistolica: "", pa_diastolica: "", percentil: "" },
  lab: { fecha_muestra: "", ...Object.fromEntries(LAB_CAMPOS.map(([, n]) => [n, ""])), observaciones: "" },
  trat: { fecha_inicio: "", terapia_id: "", esquema_insulina_id: "", dispositivo_id: "", total_basal: "", total_bolo: "", insulinas: [{ insulina_id: "", dosis_unidades: "", frecuencia: "" }], orales: [{ antidiabetico_id: "", dosis_mg: "", frecuencia: "" }] },
  evalu: { retinopatia_id: "", edema_macular: "", nefropatia_id: "", neuropatia_id: "", pie_diabetico_id: "", enf_cardiovascular_id: "", observaciones: "" },
  edu: { tema: "", modalidad: "", duracion_min: "", educador: "", observaciones: "" },
  estilo: { actividad_fisica: "", tipo_actividad: "", minutos_semana: "", dieta_especial: "", tipo_dieta: "" },
  tox: { tabaco: "", alcohol: "", drogas: "", observaciones: "" },
  eventos: [],
};

const TIPOS_EVENTO = [
  ["HIPOGLUCEMIA_LEVE", "Hipoglucemia leve"], ["HIPOGLUCEMIA_NIVEL1", "Hipoglucemia nivel 1 (54-70)"],
  ["HIPOGLUCEMIA_NIVEL2", "Hipoglucemia nivel 2 (<54)"], ["HIPOGLUCEMIA_SEVERA", "Hipoglucemia severa"],
  ["HIPOGLUCEMIA_INADVERTIDA", "Hipoglucemia inadvertida"], ["CETOACIDOSIS", "Cetoacidosis"],
  ["HOSPITALIZACION", "Hospitalización"], ["USO_GLUCAGON", "Uso de glucagón"],
];
const SINOSD = [["", "—"], ["SI", "Sí"], ["NO", "No"], ["SD", "Se desconoce"]];

function Campo({ label, children, ancho }) {
  return (
    <div className="form-group" style={ancho ? { gridColumn: `span ${ancho}` } : undefined}>
      <label className="form-label">{label}</label>
      {children}
    </div>
  );
}

const grid = (min = 170) => ({ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))`, gap: 14 });

/** Une la lista del formulario con la leída del PDF: completa los vacíos del mismo medicamento, ocupa el renglón vacío o agrega uno nuevo. */
function mezclarLista(actual, nueva, clave) {
  const lista = [...(actual || [])];
  const llenados = [], respetados = [];
  for (const n of nueva || []) {
    let i = lista.findIndex((x) => String(x[clave]) === String(n[clave]));
    if (i < 0) i = lista.findIndex((x) => !lleno(x[clave]));
    if (i < 0) { lista.push({ ...n }); llenados.push(clave); continue; }
    const r = llenarVacios(lista[i], n);
    lista[i] = r.valor; llenados.push(...r.llenados); respetados.push(...r.respetados);
  }
  return { lista, llenados, respetados };
}

// `children` = Ficha del paciente y Casos especiales; `fichaPrimero` los muestra antes de "Consulta de hoy".
const HojaConsulta = forwardRef(function HojaConsulta({ paciente, pacienteId, cats, children, fichaPrimero = false }, ref) {
  const [fecha, setFecha] = useState(hoy());
  const [abiertas, setAbiertas] = useState({});
  const [f, setF] = useState(INIT);
  const [otraFechaLab, setOtraFechaLab] = useState(false);
  const [escaneo, setEscaneo] = useState({ cargando: false, error: "", ok: null, avisos: [] });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [resultado, setResultado] = useState(null);
  const [ultima, setUltima] = useState(null);
  const [vigente, setVigente] = useState(null);
  const [toxOriginal, setToxOriginal] = useState(INIT.tox);
  const [medico, setMedico] = useState(undefined); // undefined = cargando, null = usuario sin médico vinculado

  useEffect(() => {
    getConsultas(pacienteId).then((r) => setUltima(r.data?.[0] || null)).catch(() => {});
    cargarTox();
    getMedicoActual(pacienteId).then((r) => setMedico(r.data || null)).catch(() => setMedico(null));
    getTratamiento(pacienteId).then((r) => {
      const t = r.data?.tratamientos?.[0];
      if (!t) return setVigente(null);
      const ins = (r.data.insulinas || []).filter((i) => i.tratamiento_id === t.id).map((i) => i.insulina);
      const ora = (r.data.orales || []).filter((o) => o.activo).map((o) => o.antidiabetico);
      setVigente({ t, ins, ora });
    }).catch(() => {});
  }, [pacienteId]);

  // Historia clínica (PDF): llena lo vacío de Visita, Laboratorio, Tratamiento, Estilo de vida y Toxicomanías sin pisar lo capturado
  useImperativeHandle(ref, () => ({
    aplicarImportacion(d) {
      const visita = llenarVacios(f.visita, d.visita);
      const lab = llenarVacios(f.lab, d.lab);
      const estilo = llenarVacios(f.estilo, d.estilo);
      const tox = llenarVacios(f.tox, d.tox);
      let trat = { valor: f.trat, llenados: [], respetados: [] };
      if (d.trat) {
        const base = llenarVacios(f.trat, { terapia_id: d.trat.terapia_id, esquema_insulina_id: d.trat.esquema_insulina_id, dispositivo_id: d.trat.dispositivo_id });
        const ins = mezclarLista(f.trat.insulinas, d.trat.insulinas, "insulina_id");
        const ora = mezclarLista(f.trat.orales, d.trat.orales, "antidiabetico_id");
        trat = {
          valor: { ...base.valor, insulinas: ins.lista, orales: ora.lista },
          llenados: [...base.llenados, ...ins.llenados, ...ora.llenados], respetados: [...base.respetados, ...ins.respetados, ...ora.respetados],
        };
      }
      // Una nota o receta trae la fecha de su consulta: se usa si la fecha sigue siendo la de hoy (no se pisa una fecha que ya se eligió)
      const fechaNueva = d.fecha_consulta && d.fecha_consulta !== fecha ? (fecha === hoy() ? d.fecha_consulta : null) : null;
      const fechaDoc = { llenados: fechaNueva ? ["fecha"] : [], respetados: d.fecha_consulta && d.fecha_consulta !== fecha && !fechaNueva ? ["fecha"] : [] };
      if (fechaNueva) setFecha(fechaNueva);
      const fechaRef = fechaNueva || fecha;
      if (lab.llenados.includes("fecha_muestra") && f.lab.fecha_muestra === "" && d.lab?.fecha_muestra && d.lab.fecha_muestra !== fechaRef) setOtraFechaLab(true);
      setF((p) => ({ ...p, visita: visita.valor, lab: lab.valor, estilo: estilo.valor, tox: tox.valor, trat: trat.valor }));
      setAbiertas((a) => ({
        ...a,
        ...(visita.llenados.length ? { visita: true } : {}), ...(lab.llenados.length ? { lab: true } : {}),
        ...(trat.llenados.length ? { trat: true } : {}), ...(estilo.llenados.length ? { estilo: true } : {}), ...(tox.llenados.length ? { tox: true } : {}),
      }));
      return resumen(visita, lab, estilo, tox, trat, fechaDoc);
    },
  }), [f, fecha]);

  function cargarTox() {
    getToxicomanias(pacienteId).then((r) => {
      const t = r.data?.[0];
      const base = t ? { tabaco: t.tabaco || "", alcohol: t.alcohol || "", drogas: t.drogas || "", observaciones: t.observaciones || "" } : INIT.tox;
      setToxOriginal(base);
      setF((p) => ({ ...p, tox: base }));
    }).catch(() => {});
  }

  const set = (sec, campo, valor) => setF((p) => ({ ...p, [sec]: { ...p[sec], [campo]: valor } }));
  const alternar = (k) => setAbiertas((a) => ({ ...a, [k]: !a[k] }));

  // Sube el PDF del examen y rellena los campos reconocidos; el médico revisa y guarda con la consulta
  async function escanearExamen(e) {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;
    setEscaneo({ cargando: true, error: "", ok: null, avisos: [] });
    try {
      const { data } = await conAnimacion(escanearExamenPDF(pacienteId, archivo), ANALISIS_LABORATORIO);
      // `otros_resultados`: lo que el PDF trae además de los campos de abajo (biometría, química, orina…); se guarda aparte
      setF((p) => ({ ...p, lab: { ...p.lab, ...data.valores, archivo_pdf: data.archivo, otros_resultados: data.otros || [], laboratorio_origen: data.laboratorio_nombre || "" } }));
      if (data.fecha_muestra && data.fecha_muestra !== fecha) {
        setOtraFechaLab(true);
        set("lab", "fecha_muestra", data.fecha_muestra);
      }
      setEscaneo({ cargando: false, error: "", ok: data.detalle.length, otros: (data.otros || []).length, laboratorio: data.laboratorio_nombre, avisos: data.avisos || [] });
    } catch (err) {
      setEscaneo({ cargando: false, error: err.response?.data?.error || "No se pudo leer el PDF", ok: null, avisos: [] });
    }
  }

  function cambiarVisita(campo, valor) {
    set("visita", campo, valor);
  }
  const v = f.visita;
  // La estatura se captura en cm; en la base se guarda en metros.
  const estCm = parseFloat(v.estatura);
  const imc = useMemo(() => {
    const p = parseFloat(v.peso);
    return p > 0 && estCm > 0 ? (p / ((estCm / 100) ** 2)).toFixed(2) : "";
  }, [v.peso, estCm]);
  const icc = useMemo(() => {
    const a = parseFloat(v.cintura), b = parseFloat(v.cadera);
    return a > 0 && b > 0 ? (a / b).toFixed(2) : "";
  }, [v.cintura, v.cadera]);
  const ica = useMemo(() => {
    const a = parseFloat(v.cintura);
    return a > 0 && estCm > 0 ? (a / estCm).toFixed(3) : "";
  }, [v.cintura, estCm]);

  // ¿Qué secciones traen datos?
  const llenoVisita = ["peso", "estatura", "cintura", "cadera", "musculo_kg", "grasa_kg", "grasa_pct", "grasa_visceral", "perimetro_cefalico", "pa_sistolica", "pa_diastolica"].some((k) => lleno(v[k]));
  const llenoLab = LAB_CAMPOS.some(([, n]) => lleno(f.lab[n])) || lleno(f.lab.observaciones) || !!f.lab.otros_resultados?.length;
  const tr = f.trat;
  const basal = parseFloat(tr.total_basal), bolo = parseFloat(tr.total_bolo);
  const totalDiaria = basal >= 0 || bolo >= 0 ? (basal || 0) + (bolo || 0) : null;
  const pesoKg = parseFloat(v.peso) || parseFloat(ultima?.peso) || 0;
  const porKilo = totalDiaria != null && pesoKg > 0 ? totalDiaria / pesoKg : null;
  const llenoTrat = ["terapia_id", "esquema_insulina_id", "dispositivo_id", "total_basal", "total_bolo"].some((k) => lleno(tr[k])) ||
    tr.insulinas.some((i) => lleno(i.insulina_id)) || tr.orales.some((o) => lleno(o.antidiabetico_id));
  const llenoEval = ["retinopatia_id", "edema_macular", "nefropatia_id", "neuropatia_id", "pie_diabetico_id", "enf_cardiovascular_id", "observaciones"].some((k) => lleno(f.evalu[k]));
  const llenoEdu = lleno(f.edu.tema);
  const llenoEstilo = Object.values(f.estilo).some(lleno);
  const llenoTox = JSON.stringify(f.tox) !== JSON.stringify(toxOriginal);
  const llenoEventos = f.eventos.some((e) => lleno(e.tipo));
  const totalConDatos = [llenoVisita, llenoLab, llenoTrat, llenoEval, llenoEdu, llenoEstilo, llenoTox, llenoEventos].filter(Boolean).length;

  async function guardar() {
    setError("");
    if (!fecha) return setError("La fecha de la consulta es obligatoria");
    if (!llenoVisita && totalConDatos === 0) return setError("Captura al menos una sección antes de guardar");
    if (!llenoEdu && lleno(f.edu.observaciones)) return setError("En Educación indica el tema de la sesión");
    setGuardando(true);
    try {
      const payload = {
        fecha_consulta: fecha,
        visita: { ...f.visita, estatura: estCm > 0 ? (estCm / 100).toFixed(3) : "", imc, indice_cc: icc, ica },
        laboratorio: llenoLab ? { ...f.lab, fecha_muestra: otraFechaLab ? f.lab.fecha_muestra : "" } : null,
        tratamiento: llenoTrat ? f.trat : null,
        evaluacion: llenoEval ? f.evalu : null,
        educacion: llenoEdu ? f.edu : null,
        estilo_vida: llenoEstilo ? f.estilo : null,
        toxicomanias: llenoTox ? f.tox : null,
        eventos: f.eventos.filter((e) => lleno(e.tipo)),
      };
      const { data } = await createHojaConsulta(pacienteId, payload);
      setResultado(data);
    } catch (err) {
      setError(err.response?.data?.error || "No se pudo guardar la consulta");
    } finally {
      setGuardando(false);
    }
  }

  function nuevaConsulta() {
    setF({ ...INIT, tox: toxOriginal }); setAbiertas({}); setOtraFechaLab(false); setResultado(null); setFecha(hoy()); setError("");
    cargarTox();
    getConsultas(pacienteId).then((r) => setUltima(r.data?.[0] || null)).catch(() => {});
  }

  const NOMBRES = { visita: "Visita", laboratorio: "Laboratorio", tratamiento: "Tratamiento", evaluacion: "Complicaciones", educacion: "Educación", estilo_vida: "Estilo de vida", toxicomanias: "Toxicomanías", eventos: "Eventos" };

  if (resultado) {
    return (
      <div className="card" style={{ maxWidth: 560, margin: "30px auto", textAlign: "center", padding: 34 }}>
        <motion.div
          initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 18 }}
          style={{ width: 64, height: 64, borderRadius: "50%", margin: "0 auto 16px", background: "linear-gradient(135deg,#22c55e,#16a34a)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}
        >
          <FiCheck size={32} />
        </motion.div>
        <h2 style={{ margin: "0 0 6px", fontSize: "1.2rem", color: "#0f172a" }}>Consulta registrada</h2>
        <p style={{ color: C.slate, fontSize: 14, margin: "0 0 14px" }}>
          Se guardó la consulta del <strong>{fecha}</strong> con:
        </p>
        <div style={{ display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap", marginBottom: 22 }}>
          {resultado.guardado.map((k) => (
            <span key={k} style={{ background: "#eef2ff", color: "#4338ca", borderRadius: 20, padding: "3px 12px", fontSize: 12, fontWeight: 600 }}>{NOMBRES[k] || k}</span>
          ))}
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <Link to={`/renaced/pacientes/${pacienteId}`} className="btn btn-primary">Ver expediente</Link>
          <button className="btn btn-secondary" onClick={nuevaConsulta}>Registrar otra consulta</button>
        </div>
      </div>
    );
  }

  const imcAnterior = ultima?.imc;

  return (
    <div>
      {/* Barra fija: fecha + guardar */}
      <div style={{
        position: "sticky", top: 0, zIndex: 15, background: "rgba(241,245,249,.94)", backdropFilter: "blur(6px)",
        padding: "10px 0 12px", marginBottom: 6, display: "flex", alignItems: "flex-end", gap: 14, flexWrap: "wrap",
      }}>
        <div style={{ minWidth: 190 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 800, color: C.slate, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>
            <FiCalendar size={13} /> Fecha de la consulta
          </label>
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} style={{ width: "100%", padding: "9px 10px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 14, fontWeight: 600 }} />
        </div>
        <div style={{ flex: 1, minWidth: 160, fontSize: 12.5, color: C.slate }}>
          {ultima ? <>Última consulta: <strong>{String(ultima.fecha_consulta).slice(0, 10)}</strong>{imcAnterior ? ` · IMC ${imcAnterior}` : ""}</> : "Sin consultas previas"}
          <div>Abre una sección para capturar; las que queden vacías no se guardan.</div>
          {medico === null ? (
            <div style={{ color: "#b45309" }}>⚠ Tu usuario no está vinculado a un médico: la consulta se guardará sin médico. Pide al administrador que lo vincule.</div>
          ) : medico ? (
            <div>Médico de la consulta: <strong style={{ color: "#0f172a" }}>{medico.nombre}</strong></div>
          ) : null}
        </div>
        <button className="btn btn-primary" disabled={guardando} onClick={guardar} style={{ padding: "10px 24px", fontWeight: 700 }}>
          {guardando ? "Guardando…" : `Guardar consulta${totalConDatos ? ` (${totalConDatos})` : ""}`}
        </button>
      </div>

      {error && (
        <div className="card" style={{ borderLeft: "4px solid #ef4444", color: "#b91c1c", padding: "10px 14px", marginBottom: 12, fontSize: 14 }}>{error}</div>
      )}

      {fichaPrimero && children}

      <div style={grupoTitulo}>Consulta de hoy <span style={grupoSub}>· se guarda con la fecha de la consulta</span></div>

      {/* 1 · Visita */}
      <SeccionAcordeon icono={FiActivity} color="#6366f1" titulo="Visita" descripcion="Medidas corporales y presión arterial" abierta={!!abiertas.visita} onToggle={() => alternar("visita")} estado={llenoVisita}>
        <div style={subt}>Medidas</div>
        <div style={grid(160)}>
          <Campo label="Peso (kg)"><input type="number" step="0.01" value={v.peso} onChange={(e) => cambiarVisita("peso", e.target.value)} /></Campo>
          <Campo label="Estatura (cm)"><input type="number" step="0.1" value={v.estatura} onChange={(e) => cambiarVisita("estatura", e.target.value)} placeholder={ultima?.estatura ? `Últ.: ${Math.round(ultima.estatura * 100)}` : ""} /></Campo>
          <Campo label={<>IMC <span style={auto}>(auto)</span></>}><input value={imc} readOnly style={soloLectura} /></Campo>
          <Campo label="Cintura (cm)"><input type="number" step="0.1" value={v.cintura} onChange={(e) => cambiarVisita("cintura", e.target.value)} /></Campo>
          <Campo label="Cadera (cm)"><input type="number" step="0.1" value={v.cadera} onChange={(e) => cambiarVisita("cadera", e.target.value)} /></Campo>
          <Campo label={<>ICA <span style={auto}>(cintura/estatura)</span></>}><input value={ica} readOnly style={soloLectura} /></Campo>
          <Campo label={<>ICC <span style={auto}>(cintura/cadera)</span></>}><input value={icc} readOnly style={soloLectura} /></Campo>
          <Campo label="Músculo (kg)"><input type="number" step="0.01" value={v.musculo_kg} onChange={(e) => cambiarVisita("musculo_kg", e.target.value)} /></Campo>
          <Campo label="Grasa (kg)"><input type="number" step="0.01" value={v.grasa_kg} onChange={(e) => cambiarVisita("grasa_kg", e.target.value)} /></Campo>
          <Campo label="Grasa (%)"><input type="number" step="0.01" value={v.grasa_pct} onChange={(e) => cambiarVisita("grasa_pct", e.target.value)} /></Campo>
          <Campo label="Grasa visceral"><input type="number" step="0.01" value={v.grasa_visceral} onChange={(e) => cambiarVisita("grasa_visceral", e.target.value)} /></Campo>
          <Campo label="Perímetro cefálico (cm)"><input type="number" step="0.1" value={v.perimetro_cefalico} onChange={(e) => cambiarVisita("perimetro_cefalico", e.target.value)} /></Campo>
        </div>

        <div style={{ ...subt, marginTop: 18 }}>Signos</div>
        <div style={grid(160)}>
          {paciente?.edad != null && paciente.edad < 20 && (
            <Campo label="Percentil"><input type="text" value={v.percentil} onChange={(e) => cambiarVisita("percentil", e.target.value)} placeholder="ej. p50" /></Campo>
          )}
          <Campo label="PA sistólica (mmHg)"><input type="number" value={v.pa_sistolica} onChange={(e) => cambiarVisita("pa_sistolica", e.target.value)} /></Campo>
          <Campo label="PA diastólica (mmHg)"><input type="number" value={v.pa_diastolica} onChange={(e) => cambiarVisita("pa_diastolica", e.target.value)} /></Campo>
        </div>
      </SeccionAcordeon>

      {/* 2 · Laboratorio */}
      <SeccionAcordeon icono={FiDroplet} color="#0ea5e9" titulo="Laboratorio" descripcion="HbA1c, glucosa, lípidos, función renal y otros" abierta={!!abiertas.lab} onToggle={() => alternar("lab")} estado={llenoLab}>
        <AnalizandoOverlay visible={escaneo.cargando} preset={ANALISIS_LABORATORIO} subtitulo="Lectura automática · Examen de laboratorio" etiqueta="Análisis de laboratorio" />
        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
          <span style={{ fontSize: 12.5, color: C.slate }}>¿Tienes el examen en PDF? Se leen los resultados y se llenan los campos.</span>
          <span className="ai-btn-wrapper">
            <label className="btn btn-secondary btn-sm" style={{ cursor: escaneo.cargando ? "wait" : "pointer", opacity: escaneo.cargando ? 0.6 : 1, display: "inline-flex", alignItems: "center", gap: 7 }}>
              <LuScanText size={16} style={{ color: "#7c3aed", flexShrink: 0 }} />
              {escaneo.cargando ? "Leyendo examen…" : "Subir examen (PDF)"}
              <input type="file" accept="application/pdf" hidden disabled={escaneo.cargando} onChange={escanearExamen} />
            </label>
          </span>
        </div>
        {escaneo.error && <div style={{ color: "#b91c1c", fontSize: 13, marginBottom: 10 }}>{escaneo.error}</div>}
        {escaneo.ok != null && (
          <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", borderRadius: 8, padding: "8px 12px", fontSize: 13, marginBottom: 12 }}>
            {escaneo.laboratorio ? <strong>{escaneo.laboratorio}: </strong> : null}
            se llenaron {escaneo.ok} resultado{escaneo.ok === 1 ? "" : "s"}
            {escaneo.otros > 0 ? ` y se guardarán ${escaneo.otros} más del mismo examen (biometría, química, orina…)` : ""}. Revísalos antes de guardar la consulta.
            {escaneo.avisos.map((a, i) => <div key={i} style={{ color: "#b45309" }}>⚠ {a}</div>)}
          </div>
        )}
        <div style={grid(180)}>
          {LAB_CAMPOS.map(([label, name, step]) => (
            <Campo key={name} label={label}><input type="number" step={step} value={f.lab[name]} onChange={(e) => set("lab", name, e.target.value)} /></Campo>
          ))}
        </div>
        <div style={{ marginTop: 14 }}>
          {otraFechaLab ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <Campo label="Fecha en que se tomó la muestra">
                <input type="date" value={f.lab.fecha_muestra} onChange={(e) => set("lab", "fecha_muestra", e.target.value)} />
              </Campo>
              <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: 20 }} onClick={() => { setOtraFechaLab(false); set("lab", "fecha_muestra", ""); }}>Usar la fecha de la consulta</button>
            </div>
          ) : (
            <button type="button" onClick={() => setOtraFechaLab(true)} style={{ background: "none", border: "none", color: C.violet, fontSize: 12.5, cursor: "pointer", padding: 0, fontWeight: 600 }}>
              La muestra se tomó otro día…
            </button>
          )}
        </div>
        <div style={{ marginTop: 14 }}>
          <Campo label="Observaciones"><textarea rows={2} value={f.lab.observaciones} onChange={(e) => set("lab", "observaciones", e.target.value)} style={{ resize: "vertical" }} /></Campo>
        </div>
      </SeccionAcordeon>

      {/* 3 · Tratamiento */}
      <SeccionAcordeon icono={FiHeart} color="#ec4899" titulo="Tratamiento" descripcion="Solo si inicia o cambia el tratamiento" abierta={!!abiertas.trat} onToggle={() => alternar("trat")} estado={llenoTrat}>
        {vigente && (
          <div style={{ background: "#fdf2f8", border: "1px solid #fbcfe8", borderRadius: 10, padding: "9px 14px", fontSize: 12.5, color: "#9d174d", marginBottom: 14 }}>
            <strong>Registrado actualmente:</strong>{" "}
            {[vigente.t.terapia, vigente.t.esquema_insulina, vigente.t.dispositivo, ...vigente.ins, ...vigente.ora].filter(Boolean).join(" · ") || "sin detalle"}
            {vigente.t.total_diaria != null ? ` · Total ${Number(vigente.t.total_diaria)} U/día (basal ${Number(vigente.t.total_basal ?? 0)}, bolo ${Number(vigente.t.total_bolo ?? 0)}${vigente.t.dosis_por_kilo != null ? `, ${Number(vigente.t.dosis_por_kilo).toFixed(2)} U/kg` : ""})` : ""}
            {vigente.t.fecha_inicio ? ` (desde ${String(vigente.t.fecha_inicio).slice(0, 10)})` : ""}.
            {" "}Captura aquí solo si hay un cambio.
          </div>
        )}
        <div style={grid(200)}>
          <Campo label="Inicio del tratamiento">
            <input type="date" value={tr.fecha_inicio || fecha} onChange={(e) => set("trat", "fecha_inicio", e.target.value)} />
          </Campo>
          <Campo label="Terapia">
            <select value={tr.terapia_id} onChange={(e) => set("trat", "terapia_id", e.target.value)}>
              <option value="">— Seleccionar —</option>{TERAPIAS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
            </select>
          </Campo>
          <Campo label="Esquema de insulina">
            <select value={tr.esquema_insulina_id} onChange={(e) => set("trat", "esquema_insulina_id", e.target.value)}>
              <option value="">— Seleccionar —</option>{ESQUEMAS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
            </select>
          </Campo>
          <Campo label="Dispositivo">
            <select value={tr.dispositivo_id} onChange={(e) => set("trat", "dispositivo_id", e.target.value)}>
              <option value="">— Seleccionar —</option>{DISPOSITIVOS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
            </select>
          </Campo>
        </div>

        <div style={{ ...subt, marginTop: 18 }}>Insulinas</div>
        {tr.insulinas.map((i, idx) => (
          <div key={idx} style={{ ...grid(160), alignItems: "end", marginBottom: 8 }}>
            <Campo label="Insulina">
              <select value={i.insulina_id} onChange={(e) => set("trat", "insulinas", tr.insulinas.map((x, k) => (k === idx ? { ...x, insulina_id: e.target.value } : x)))}>
                <option value="">— Ninguna —</option>{INSULINAS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
              </select>
            </Campo>
            <Campo label="Dosis (U)"><input type="number" step="0.01" value={i.dosis_unidades} onChange={(e) => set("trat", "insulinas", tr.insulinas.map((x, k) => (k === idx ? { ...x, dosis_unidades: e.target.value } : x)))} /></Campo>
            <Campo label="Frecuencia"><input type="text" value={i.frecuencia} onChange={(e) => set("trat", "insulinas", tr.insulinas.map((x, k) => (k === idx ? { ...x, frecuencia: e.target.value } : x)))} placeholder="ej. antes de cada comida" /></Campo>
            {tr.insulinas.length > 1 && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => set("trat", "insulinas", tr.insulinas.filter((_, k) => k !== idx))} title="Quitar"><FiX /></button>
            )}
          </div>
        ))}
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => set("trat", "insulinas", [...tr.insulinas, { insulina_id: "", dosis_unidades: "", frecuencia: "" }])}><FiPlus /> Otra insulina</button>

        <div style={{ ...subt, marginTop: 18 }}>Dosis total de insulina</div>
        <div style={{ ...grid(160), alignItems: "end" }}>
          <Campo label="Total basal (U/día)"><input type="number" min="0" step="0.01" value={tr.total_basal} onChange={(e) => set("trat", "total_basal", e.target.value)} /></Campo>
          <Campo label="Total bolo (U/día)"><input type="number" min="0" step="0.01" value={tr.total_bolo} onChange={(e) => set("trat", "total_bolo", e.target.value)} /></Campo>
          <Campo label="Total diaria (U)"><input type="text" readOnly value={totalDiaria != null ? totalDiaria.toFixed(2) : ""} style={{ background: "#f1f5f9", fontWeight: 600 }} /></Campo>
          <Campo label="Total por kilo (U/kg)"><input type="text" readOnly value={porKilo != null ? porKilo.toFixed(2) : ""} placeholder={totalDiaria != null && !pesoKg ? "Falta el peso" : ""} style={{ background: "#f1f5f9", fontWeight: 600 }} /></Campo>
        </div>

        <div style={{ ...subt, marginTop: 18 }}>Antidiabéticos orales</div>
        {tr.orales.map((o, idx) => (
          <div key={idx} style={{ ...grid(160), alignItems: "end", marginBottom: 8 }}>
            <Campo label="Medicamento">
              <select value={o.antidiabetico_id} onChange={(e) => set("trat", "orales", tr.orales.map((x, k) => (k === idx ? { ...x, antidiabetico_id: e.target.value } : x)))}>
                <option value="">— Ninguno —</option>{ORALES.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
              </select>
            </Campo>
            <Campo label="Dosis (mg)"><input type="number" step="0.01" value={o.dosis_mg} onChange={(e) => set("trat", "orales", tr.orales.map((x, k) => (k === idx ? { ...x, dosis_mg: e.target.value } : x)))} /></Campo>
            <Campo label="Frecuencia"><input type="text" value={o.frecuencia} onChange={(e) => set("trat", "orales", tr.orales.map((x, k) => (k === idx ? { ...x, frecuencia: e.target.value } : x)))} placeholder="ej. 1 vez al día con desayuno" /></Campo>
            {tr.orales.length > 1 && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => set("trat", "orales", tr.orales.filter((_, k) => k !== idx))} title="Quitar"><FiX /></button>
            )}
          </div>
        ))}
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => set("trat", "orales", [...tr.orales, { antidiabetico_id: "", dosis_mg: "", frecuencia: "" }])}><FiPlus /> Otro medicamento</button>
      </SeccionAcordeon>

      {/* 4 · Complicaciones */}
      <SeccionAcordeon icono={FiShield} color="#f59e0b" titulo="Complicaciones" descripcion="Retinopatía, nefropatía, neuropatía, pie diabético y cardiovascular" abierta={!!abiertas.evalu} onToggle={() => alternar("evalu")} estado={llenoEval}>
        <div style={grid(200)}>
          {[["Retinopatía", "retinopatia_id", cats.retinopatia], ["Edema macular", "edema_macular", [{ id: "SI", descripcion: "Sí" }, { id: "NO", descripcion: "No" }]], ["Nefropatía", "nefropatia_id", cats.nefropatia], ["Neuropatía", "neuropatia_id", cats.neuropatia], ["Pie diabético", "pie_diabetico_id", cats.pie_diabetico], ["Enf. cardiovascular", "enf_cardiovascular_id", cats.cardiovascular]].map(([label, campo, opciones]) => (
            <Campo key={campo} label={label}>
              <select value={f.evalu[campo]} onChange={(e) => set("evalu", campo, e.target.value)}>
                <option value="">— Sin registro —</option>
                {(opciones || []).map((o) => <option key={o.id} value={o.id}>{o.descripcion}</option>)}
              </select>
            </Campo>
          ))}
          <Campo label="Observaciones" ancho={2}><textarea rows={2} value={f.evalu.observaciones} onChange={(e) => set("evalu", "observaciones", e.target.value)} style={{ resize: "vertical" }} /></Campo>
        </div>
      </SeccionAcordeon>

      {/* 5 · Educación */}
      <SeccionAcordeon icono={FiBookOpen} color="#10b981" titulo="Educación" descripcion="Sesión educativa en diabetes" abierta={!!abiertas.edu} onToggle={() => alternar("edu")} estado={llenoEdu}>
        <div style={grid(200)}>
          <Campo label="Tema" ancho={2}><input type="text" value={f.edu.tema} onChange={(e) => set("edu", "tema", e.target.value)} placeholder="ej. Conteo de carbohidratos, ajuste de dosis…" /></Campo>
          <Campo label="Modalidad">
            <select value={f.edu.modalidad} onChange={(e) => set("edu", "modalidad", e.target.value)}>
              <option value="">Seleccionar</option>{["Individual", "Grupal", "Virtual", "Taller"].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Campo>
          <Campo label="Duración (min)"><input type="number" value={f.edu.duracion_min} onChange={(e) => set("edu", "duracion_min", e.target.value)} /></Campo>
          <Campo label="Educador"><input type="text" value={f.edu.educador} onChange={(e) => set("edu", "educador", e.target.value)} /></Campo>
          <Campo label="Observaciones" ancho={2}><textarea rows={2} value={f.edu.observaciones} onChange={(e) => set("edu", "observaciones", e.target.value)} style={{ resize: "vertical" }} /></Campo>
        </div>
      </SeccionAcordeon>

      {/* 6 · Estilo de vida */}
      <SeccionAcordeon icono={FiSun} color="#f97316" titulo="Estilo de vida" descripcion="Actividad física y dieta" abierta={!!abiertas.estilo} onToggle={() => alternar("estilo")} estado={llenoEstilo}>
        <div style={grid(200)}>
          <Campo label="¿Realiza actividad física?">
            <select value={f.estilo.actividad_fisica} onChange={(e) => set("estilo", "actividad_fisica", e.target.value)}>
              {SINOSD.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
            </select>
          </Campo>
          <Campo label="Tipo de actividad"><input type="text" value={f.estilo.tipo_actividad} onChange={(e) => set("estilo", "tipo_actividad", e.target.value)} placeholder="ej. caminata, natación" /></Campo>
          <Campo label="Minutos por semana"><input type="number" value={f.estilo.minutos_semana} onChange={(e) => set("estilo", "minutos_semana", e.target.value)} /></Campo>
          <Campo label="¿Sigue dieta especial?">
            <select value={f.estilo.dieta_especial} onChange={(e) => set("estilo", "dieta_especial", e.target.value)}>
              {SINOSD.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
            </select>
          </Campo>
          <Campo label="Tipo de dieta"><input type="text" value={f.estilo.tipo_dieta} onChange={(e) => set("estilo", "tipo_dieta", e.target.value)} placeholder="ej. conteo de carbohidratos" /></Campo>
        </div>
      </SeccionAcordeon>

      {/* 7 · Toxicomanías */}
      <SeccionAcordeon icono={FiWind} color="#64748b" titulo="Toxicomanías" descripcion="Tabaco, alcohol y drogas (se actualiza el registro del paciente)" abierta={!!abiertas.tox} onToggle={() => alternar("tox")} estado={llenoTox} etiqueta={llenoTox ? "✓ Modificado" : toxOriginal.tabaco || toxOriginal.alcohol || toxOriginal.drogas ? "Registrado" : "Sin datos"}>
        <div style={grid(180)}>
          {[["Tabaco", "tabaco"], ["Alcohol", "alcohol"], ["Drogas", "drogas"]].map(([label, campo]) => (
            <Campo key={campo} label={label}>
              <select value={f.tox[campo]} onChange={(e) => set("tox", campo, e.target.value)}>
                {SINOSD.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
              </select>
            </Campo>
          ))}
          <Campo label="Observaciones" ancho={2}><input type="text" value={f.tox.observaciones} onChange={(e) => set("tox", "observaciones", e.target.value)} /></Campo>
        </div>
      </SeccionAcordeon>

      {/* 8 · Eventos */}
      <SeccionAcordeon icono={FiAlertTriangle} color="#ef4444" titulo="Eventos agudos" descripcion="Hipoglucemias, cetoacidosis, hospitalizaciones, uso de glucagón" abierta={!!abiertas.eventos} onToggle={() => alternar("eventos")} estado={llenoEventos} etiqueta={llenoEventos ? `✓ ${f.eventos.filter((e) => lleno(e.tipo)).length} por guardar` : "Sin datos"}>
        {f.eventos.map((ev, idx) => (
          <div key={idx} style={{ ...grid(170), alignItems: "end", marginBottom: 10, paddingBottom: 10, borderBottom: "1px dashed #eef2f7" }}>
            <Campo label="Tipo de evento">
              <select value={ev.tipo} onChange={(e) => setF((p) => ({ ...p, eventos: p.eventos.map((x, k) => (k === idx ? { ...x, tipo: e.target.value } : x)) }))}>
                <option value="">— Seleccionar —</option>{TIPOS_EVENTO.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
              </select>
            </Campo>
            <Campo label="Fecha del evento"><input type="date" value={ev.fecha || fecha} onChange={(e) => setF((p) => ({ ...p, eventos: p.eventos.map((x, k) => (k === idx ? { ...x, fecha: e.target.value } : x)) }))} /></Campo>
            <Campo label="Descripción / causa"><input type="text" value={ev.descripcion} onChange={(e) => setF((p) => ({ ...p, eventos: p.eventos.map((x, k) => (k === idx ? { ...x, descripcion: e.target.value } : x)) }))} /></Campo>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, paddingBottom: 9 }}>
              <input type="checkbox" checked={!!ev.requirio_hospitalizacion} onChange={(e) => setF((p) => ({ ...p, eventos: p.eventos.map((x, k) => (k === idx ? { ...x, requirio_hospitalizacion: e.target.checked } : x)) }))} /> Requirió hospitalización
            </label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setF((p) => ({ ...p, eventos: p.eventos.filter((_, k) => k !== idx) }))} title="Quitar"><FiX /></button>
          </div>
        ))}
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setF((p) => ({ ...p, eventos: [...p.eventos, { tipo: "", fecha: "", descripcion: "", requirio_hospitalizacion: false }] }))}><FiPlus /> Agregar evento</button>
      </SeccionAcordeon>

      {!fichaPrimero && children}
    </div>
  );
});
export default HojaConsulta;

const grupoTitulo = { fontSize: 13, fontWeight: 800, color: "#334155", textTransform: "uppercase", letterSpacing: "0.07em", margin: "18px 2px 10px" };
const grupoSub = { fontWeight: 500, textTransform: "none", letterSpacing: 0, color: "#94a3b8", fontSize: 12 };
const auto = { fontSize: 11, color: "#94a3b8", fontWeight: 400 };
const soloLectura = { background: "#f8fafc", color: "#64748b" };
const subt = { fontSize: 12, fontWeight: 800, color: "#334155", textTransform: "uppercase", letterSpacing: "0.05em", margin: "0 0 8px", paddingBottom: 6, borderBottom: "1px solid #f1f5f9" };
