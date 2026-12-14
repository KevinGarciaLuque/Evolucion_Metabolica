import { useEffect, useState } from "react";
import { hoyISO } from "../../../../shared/utils/zonaHoraria";
import { edadDetallada } from "../../../../shared/utils/edad";
import { FiUploadCloud, FiCheckCircle } from "react-icons/fi";
import { Link, useNavigate, useParams } from "react-router-dom";
import RenacedLayout from "../components/RenacedLayout";
import FlagIcon from "../../../../shared/components/FlagIcon";
import SuccessModal from "../../../../shared/components/SuccessModal";
import ImportarHistoriaClinica from "../components/ImportarHistoriaClinica";
import { llenarVacios } from "../utils/historiaClinica";
import { getConsentimientos, subirConsentimiento, getUnidadesPaciente, getMedicosPaciente, getPaciente, createPaciente, updatePaciente, checkCurpPaciente, buscarColoniasCatalogo } from "../api/renacedApi";

const ESTADOS_MX = [
  ["AS","Aguascalientes"],["BC","Baja California"],["BS","Baja California Sur"],
  ["CC","Campeche"],["CS","Chiapas"],["CH","Chihuahua"],["DF","Ciudad de México"],
  ["CL","Coahuila"],["CM","Colima"],["DG","Durango"],["GT","Guanajuato"],
  ["GR","Guerrero"],["HG","Hidalgo"],["JC","Jalisco"],["MC","Estado de México"],
  ["MN","Michoacán"],["MS","Morelos"],["NT","Nayarit"],["NL","Nuevo León"],
  ["OC","Oaxaca"],["PL","Puebla"],["QT","Querétaro"],["QR","Quintana Roo"],
  ["SP","San Luis Potosí"],["SL","Sinaloa"],["SR","Sonora"],["TC","Tabasco"],
  ["TS","Tamaulipas"],["TL","Tlaxcala"],["VZ","Veracruz"],["YN","Yucatán"],
  ["ZS","Zacatecas"],
];

const TIPOS_DM = [
  { id: 1, label: "Tipo 1" },
  { id: 2, label: "Tipo 2" },
  { id: 3, label: "Gestacional" },
  { id: 4, label: "Otros" },
];

const TIPOS_DM_OTRAS = [
  { id: 1, label: "MODY" },
  { id: 2, label: "LADA" },
  { id: 3, label: "Pancreatectomía" },
  { id: 4, label: "Fibrosis Quística" },
  { id: 5, label: "Otro" },
];

const DM_COLOR = {
  1: { bg: "#dbeafe", color: "#1e40af" },
  2: { bg: "#fef9c3", color: "#92400e" },
  3: { bg: "#fce7f3", color: "#9d174d" },
  4: { bg: "#f3e8ff", color: "#6b21a8" },
};

const ESTATUS = [
  { id: 1, label: "Activo",   color: "#16a34a" },
  { id: 2, label: "Baja",     color: "#dc2626" },
  { id: 3, label: "Inactivo", color: "#d97706" },
];

const INIT = {
  tipo_diabetes_id: "", tipo_diabetes_otra_id: "",
  expediente: "", iniciales: "",
  nombre: "", ap_pat: "", ap_mat: "",
  sexo: "", fecha_nacimiento: "", curp: "",
  estado_nacimiento: "", pais_nacimiento_id: "",
  nivel_ingresos_id: "", nivel_educativo_id: "", anios_estudio: "",
  estado_residencia: "", colonia: "", calle_num: "",
  codigo_postal: "", telefonos: "", email: "",
  seguro_medico_id: "", establecimiento_cve: "", unidad_servicio_id: "", medico_curp: "",
  tiene_aviso_privacidad: false, tiene_consentimiento: false,
  estatus_id: 1,
};

function calcIniciales(nombre, apPat, apMat) {
  return [apPat, apMat, nombre]
    .filter(Boolean)
    .map((s) => s.trim()[0]?.toUpperCase() || "")
    .join("");
}

const Campo = ({ label, name, type = "text", required, children, colSpan, value, onChange, min, max }) => (
  <div className="form-group" style={colSpan ? { gridColumn: `span ${colSpan}` } : {}}>
    <label className="form-label">
      {label}{required && <span style={{ color: "#ef4444" }}> *</span>}
    </label>
    {children ?? (
      <input type={type} name={name} value={value} onChange={onChange} required={required} min={min} max={max} />
    )}
  </div>
);


const CURP_RE = /^[A-Z]{4}\d{6}[HMX][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z0-9]\d$/;

function errorFecha(v) {
  if (!v) return null;
  const anio = Number(v.slice(0, 4));
  if (v > hoyISO()) return "La fecha de nacimiento no puede ser futura";
  if (anio < 1900) return "El año debe ser 1900 o posterior";
  if (anio < Number(hoyISO().slice(0, 4)) - 120) return "La edad no puede ser mayor a 120 años";
  return null;
}

// El sistema anterior llenaba con "TEMPO" las CURP que no se conocían. Se aceptan solo si el
// paciente ya la traía; no se pueden capturar en registros nuevos.
const esCurpTemporal = (curp) => /TEMPO$/.test(curp || "");

function errorCurp(curp, fecha, curpGuardada) {
  if (!curp) return null;
  if (esCurpTemporal(curp)) {
    return curp === curpGuardada ? null : "No se permiten CURP temporales (TEMPO). Escribe la CURP real o deja el campo vacío";
  }
  if (!CURP_RE.test(curp)) return "El CURP no tiene un formato válido (18 caracteres)";
  if (fecha) {
    const [a, m, d] = fecha.split("-");
    if (curp.slice(4, 10) !== `${a.slice(2)}${m}${d}`) {
      return "La fecha dentro del CURP no coincide con la fecha de nacimiento";
    }
  }
  return null;
}

function ColoniaCombo({ estado, value, onChange, onElegir }) {
  const [opciones, setOpciones] = useState([]);
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    if (!estado || !abierto) return undefined;
    let cancelado = false;
    const t = setTimeout(() => {
      buscarColoniasCatalogo(estado, value)
        .then((r) => { if (!cancelado) setOpciones(r.data); })
        .catch(() => { if (!cancelado) setOpciones([]); });
    }, 250);
    return () => { cancelado = true; clearTimeout(t); };
  }, [estado, value, abierto]);

  return (
    <div style={{ position: "relative" }}>
      <input
        type="text"
        name="colonia"
        value={value}
        onChange={onChange}
        onFocus={() => setAbierto(true)}
        onBlur={() => setTimeout(() => setAbierto(false), 150)}
        disabled={!estado}
        autoComplete="off"
        placeholder={estado ? "Escribe para buscar…" : "Selecciona primero el estado"}
      />
      {abierto && estado && opciones.length > 0 && (
        <ul style={{
          position: "absolute", zIndex: 20, left: 0, right: 0, top: "100%", margin: 0, padding: 4,
          listStyle: "none", maxHeight: 240, overflowY: "auto", background: "#fff",
          border: "1px solid #cbd5e1", borderRadius: 8, boxShadow: "0 8px 24px rgba(0,0,0,.15)",
        }}>
          {opciones.map((o, i) => (
            <li
              key={`${o.cp}-${o.colonia}-${i}`}
              onMouseDown={(e) => { e.preventDefault(); onElegir(o); setAbierto(false); }}
              style={{ padding: "6px 10px", cursor: "pointer", fontSize: 13, color: "#0f172a", borderRadius: 6 }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#eef2ff"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              <strong>{o.colonia}</strong>
              <span style={{ color: "#64748b" }}> · {o.municipio} · CP {o.cp}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const msgError = { fontSize: 12, color: "#dc2626", marginTop: 4 };

export default function RenacedPacienteForm() {
  const { id }     = useParams();
  const navigate   = useNavigate();
  const esEdicion  = Boolean(id);

  const [form, setForm]             = useState(INIT);
  const [guardando, setGuardando]   = useState(false);
  const [error, setError]           = useState(null);
  const [inicialesAuto, setInicialesAuto] = useState(true);
  const [curpGuardada, setCurpGuardada] = useState("");
  const [curpDuplicado, setCurpDuplicado] = useState(null); // { id, nombre, ap_pat, ap_mat } | null
  const [confirmaCurpDuplicado, setConfirmaCurpDuplicado] = useState(false);
  const [verificandoCurp, setVerificandoCurp] = useState(false);
  const [exito, setExito] = useState(false);
  const [unidades, setUnidades] = useState({ admin: false, lista: [] });
  const [medicos, setMedicos] = useState([]);
  const [archivos, setArchivos] = useState({ aviso: null, consentimiento: null }); // archivos elegidos, se suben al guardar
  const [consentActual, setConsentActual] = useState(null);                         // estado en el servidor (edición)
  const [avisoSubida, setAvisoSubida] = useState("");

  useEffect(() => {
    if (!esEdicion) return;
    getConsentimientos(id).then((r) => setConsentActual(r.data)).catch(() => {});
  }, [id, esEdicion]);

  useEffect(() => {
    getUnidadesPaciente()
      .then((r) => setUnidades({ admin: r.data.admin, lista: r.data.unidades || [] }))
      .catch(() => {});
  }, []);

  // Médicos de la clínica elegida (el servidor limita a la propia clínica a quien no es admin de país)
  useEffect(() => {
    getMedicosPaciente(unidades.admin ? form.unidad_servicio_id : null)
      .then((r) => setMedicos(r.data || []))
      .catch(() => setMedicos([]));
  }, [unidades.admin, form.unidad_servicio_id]);

  useEffect(() => {
    if (!esEdicion) return;
    getPaciente(id).then((r) => {
      const p = r.data;
      setForm({
        tipo_diabetes_id:      p.diagnostico?.tipo_diabetes_id     || "",
        tipo_diabetes_otra_id: p.diagnostico?.tipo_diabetes_otra_id || "",
        expediente:            p.expediente            || "",
        iniciales:             p.iniciales             || "",
        nombre:                p.nombre                || "",
        ap_pat:                p.ap_pat                || "",
        ap_mat:                p.ap_mat                || "",
        sexo:                  p.sexo                  || "",
        fecha_nacimiento:      p.fecha_nacimiento?.slice(0, 10) || "",
        curp:                  p.curp                  || "",
        estado_nacimiento:     p.estado_nacimiento     || "",
        pais_nacimiento_id:    p.pais_nacimiento_id    || "",
        nivel_ingresos_id:     p.nivel_ingresos_id     || "",
        nivel_educativo_id:    p.nivel_educativo_id    || "",
        anios_estudio:         p.anios_estudio ?? "",
        estado_residencia:     p.estado_residencia     || "",
        colonia:               p.colonia               || "",
        calle_num:             p.calle_num             || "",
        codigo_postal:         p.codigo_postal         || "",
        telefonos:             p.telefonos             || "",
        email:                 p.email                 || "",
        seguro_medico_id:      p.seguro_medico_id      || "",
        medico_curp:           p.medico_curp           || "",
        establecimiento_cve:   p.establecimiento_cve   || "",
        unidad_servicio_id:    p.unidad_servicio_id    || "",
        tiene_aviso_privacidad: Boolean(p.tiene_aviso_privacidad),
        tiene_consentimiento:   Boolean(p.tiene_consentimiento),
        estatus_id:             p.estatus_id || 1,
      });
      setCurpGuardada(p.curp || "");
      if (p.iniciales) setInicialesAuto(false);
    }).catch(() => setError("No se pudo cargar el paciente"));
  }, [id, esEdicion]);

  // Historia clínica (PDF): llena solo los campos vacíos del formulario; el usuario revisa y guarda
  function importarHistoria(d) {
    const r = llenarVacios(form, { ...d.paciente, tipo_diabetes_id: d.diagnostico?.tipo_diabetes_id });
    // El subtipo (LADA, MODY) solo si quedó el tipo que trae el documento
    const otra = d.diagnostico?.tipo_diabetes_otra_id;
    if (otra && String(r.valor.tipo_diabetes_id) === "4" && !r.valor.tipo_diabetes_otra_id) { r.valor.tipo_diabetes_otra_id = otra; r.llenados.push("tipo_diabetes_otra_id"); }
    if (!r.valor.iniciales) r.valor.iniciales = calcIniciales(r.valor.nombre, r.valor.ap_pat, r.valor.ap_mat);
    setForm(r.valor);
    return { llenados: r.llenados.length, respetados: r.respetados.length };
  }

  function cambiar(e) {
    const { name, value, type, checked } = e.target;
    let val = type === "checkbox" ? checked : value;
    if (type === "date" && val) {
      // El input nativo no limita el año a 4 dígitos mientras se escribe
      // (deja teclear "55555"); se trunca aquí para evitar fechas inválidas.
      const [anio, mes, dia] = val.split("-");
      if (anio && anio.length > 4) val = `${anio.slice(0, 4)}-${mes}-${dia}`;
    }
    if (name === "curp") val = val.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (name === "nombre" || name === "ap_pat" || name === "ap_mat") val = val.toLocaleUpperCase("es-MX"); // la base va en mayúsculas
    setForm((f) => {
      const next = { ...f, [name]: val };
      if (name === "unidad_servicio_id") next.medico_curp = ""; // el médico es de la clínica: se vuelve a elegir
      if (inicialesAuto && (name === "nombre" || name === "ap_pat" || name === "ap_mat")) {
        const n  = name === "nombre"  ? val : f.nombre;
        const pp = name === "ap_pat"  ? val : f.ap_pat;
        const pm = name === "ap_mat"  ? val : f.ap_mat;
        next.iniciales = calcIniciales(n, pp, pm);
      }
      if (name === "estado_residencia" && value !== f.estado_residencia) {
        next.colonia = "";
        next.codigo_postal = "";
      }
      if (name === "tipo_diabetes_id" && value !== "4") {
        next.tipo_diabetes_otra_id = "";
      }
      return next;
    });
  }

  function cambiarIniciales(e) {
    setInicialesAuto(false);
    setForm((f) => ({ ...f, iniciales: e.target.value.toUpperCase() }));
  }

  async function verificarCurp() {
    const curp = form.curp.trim();
    setCurpDuplicado(null);
    setConfirmaCurpDuplicado(false);
    if (curp.length < 18) return;
    setVerificandoCurp(true);
    try {
      const { data } = await checkCurpPaciente(curp, esEdicion ? id : null);
      if (data.existe) setCurpDuplicado(data.paciente);
    } catch {
      // si falla la verificación, no bloqueamos el flujo
    } finally {
      setVerificandoCurp(false);
    }
  }

  async function guardar(e) {
    e.preventDefault();
    if (!form.tipo_diabetes_id) {
      setError("Selecciona el tipo de diabetes");
      return;
    }
    if (String(form.tipo_diabetes_id) === "4" && !form.tipo_diabetes_otra_id) {
      setError("Selecciona el subtipo de diabetes");
      return;
    }
    const errF = errorFecha(form.fecha_nacimiento);
    if (errF) { setError(errF); return; }
    const errC = errorCurp(form.curp, form.fecha_nacimiento, curpGuardada);
    if (errC) { setError(errC); return; }
    if (curpDuplicado && !confirmaCurpDuplicado) {
      setError("Ya existe un paciente con este CURP. Confirma que quieres registrarlo de todas formas, o revisa el expediente existente.");
      return;
    }
    setError(null);
    setGuardando(true);
    try {
      // El "firmado" depende del archivo: lo marca el servidor al subirlo, no el formulario.
      const { tiene_aviso_privacidad, tiene_consentimiento, ...datos } = form;
      let pacId = id;
      if (esEdicion) {
        await updatePaciente(id, datos);
      } else {
        const r = await createPaciente({ ...datos, tiene_aviso_privacidad: false, tiene_consentimiento: false });
        pacId = r.data.id;
      }
      // Si falla una subida el paciente ya quedó guardado: se avisa cuál para subirla desde "Consentimientos".
      const fallidos = [];
      for (const tipo of ["aviso", "consentimiento"]) {
        if (!archivos[tipo]) continue;
        try { await subirConsentimiento(pacId, tipo, archivos[tipo]); }
        catch { fallidos.push(tipo === "aviso" ? "el aviso de privacidad" : "el consentimiento informado"); }
      }
      setAvisoSubida(fallidos.length ? `No se pudo subir ${fallidos.join(" ni ")}. Súbelo desde el botón "Consentimientos" del paciente.` : "");
      if (esEdicion && !fallidos.length) navigate("/renaced/pacientes");
      else setExito(true);
    } catch (err) {
      setError(err.response?.data?.error || "Error al guardar");
    } finally {
      setGuardando(false);
    }
  }

  const tipoDM = TIPOS_DM.find((t) => String(t.id) === String(form.tipo_diabetes_id));
  const dmColor = tipoDM ? DM_COLOR[tipoDM.id] : null;

  return (
    <RenacedLayout>
      <div className="page-header">
        <div>
          <h1>{esEdicion ? "Editar Paciente" : "Nuevo Paciente"} — RENACED</h1>
          <p className="page-subtitle" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <FlagIcon codigo="mx" size={13} /> Registro Nacional de Diabetes
          </p>
        </div>
        {tipoDM && (
          <span style={{
            padding: "4px 14px", borderRadius: 20, fontSize: 13, fontWeight: 700,
            background: dmColor.bg, color: dmColor.color,
          }}>
            {tipoDM.label}
          </span>
        )}
      </div>

      <ImportarHistoriaClinica
        pacienteId={esEdicion ? id : undefined}
        onImportar={importarHistoria}
        texto={esEdicion ? "Completar con historia clínica (PDF)" : "Crear desde historia clínica (PDF)"}
        ayuda="Se leen nombre, CURP, domicilio, contacto, seguro y tipo de diabetes del PDF y se llenan los campos vacíos. Revisa antes de guardar."
      />

      <form onSubmit={guardar}>

        {/* ── Tipo de Diabetes ─────────────────────────────────────────────── */}
        <div className="card">
          <h3 style={{ margin: "0 0 16px", fontSize: "0.9rem", color: "#6366f1" }}>
            Tipo de Diabetes
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16 }}>
            <Campo label="Tipo de Diabetes" name="tipo_diabetes_id" required>
              <select name="tipo_diabetes_id" value={form.tipo_diabetes_id} onChange={cambiar} required>
                <option value="">— Seleccionar —</option>
                {TIPOS_DM.map(({ id, label }) => (
                  <option key={id} value={id}>{label}</option>
                ))}
              </select>
            </Campo>
            {String(form.tipo_diabetes_id) === "4" && (
              <Campo label="Subtipo" name="tipo_diabetes_otra_id" required>
                <select name="tipo_diabetes_otra_id" value={form.tipo_diabetes_otra_id} onChange={cambiar} required>
                  <option value="">— Seleccionar —</option>
                  {TIPOS_DM_OTRAS.map(({ id, label }) => (
                    <option key={id} value={id}>{label}</option>
                  ))}
                </select>
              </Campo>
            )}
          </div>
        </div>

        {/* ── Ficha de Identificación ──────────────────────────────────────── */}
        <div className="card" style={{ marginTop: 16 }}>
          <h3 style={{ margin: "0 0 16px", fontSize: "0.9rem", color: "#6366f1" }}>
            Ficha de Identificación
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 16 }}>
            <Campo label="Expediente Interno" name="expediente" value={form.expediente} onChange={cambiar} />
            <div className="form-group">
              <label className="form-label">
                Iniciales <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 400 }}>(auto)</span>
              </label>
              <input
                type="text"
                name="iniciales"
                value={form.iniciales}
                onChange={cambiarIniciales}
                maxLength={10}
                style={{ textTransform: "uppercase", fontFamily: "monospace" }}
                placeholder="Auto"
              />
            </div>
            <Campo label="Apellido Paterno" name="ap_pat" required value={form.ap_pat} onChange={cambiar} />
            <Campo label="Apellido Materno" name="ap_mat" value={form.ap_mat} onChange={cambiar} />
            <Campo label="Nombre(s)" name="nombre" required value={form.nombre} onChange={cambiar} />
            <Campo label="Sexo" name="sexo" required>
              <select name="sexo" value={form.sexo} onChange={cambiar} required>
                <option value="">— Seleccionar —</option>
                <option value="M">Hombre</option>
                <option value="F">Mujer</option>
                <option value="I">Intersexual</option>
                <option value="N">No reportado</option>
              </select>
            </Campo>
            <Campo label="Fecha de Nacimiento" name="fecha_nacimiento">
              <input
                type="date"
                name="fecha_nacimiento"
                value={form.fecha_nacimiento}
                onChange={cambiar}
                min="1900-01-01"
                max={hoyISO()}
              />
              {errorFecha(form.fecha_nacimiento)
                ? <span style={msgError}>{errorFecha(form.fecha_nacimiento)}</span>
                : edadDetallada(form.fecha_nacimiento) && (
                  <span style={{ fontSize: 12, color: "#475569", fontWeight: 600 }}>
                    Edad: {edadDetallada(form.fecha_nacimiento).texto}
                  </span>
                )}
            </Campo>
            <Campo label="Estado de Nacimiento" name="estado_nacimiento">
              <select name="estado_nacimiento" value={form.estado_nacimiento} onChange={cambiar}>
                <option value="">— Seleccionar —</option>
                {ESTADOS_MX.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
                <option value="NE">Nacido en el extranjero</option>
              </select>
            </Campo>
            <Campo label="CURP" name="curp" colSpan={2}>
              <input
                type="text"
                name="curp"
                value={form.curp}
                onChange={cambiar}
                onBlur={verificarCurp}
                maxLength={18}
                style={{ textTransform: "uppercase", fontFamily: "monospace", letterSpacing: "0.05em" }}
                placeholder="XXXX000000XXXXXXXX"
              />
              {form.curp.length === 18 && errorCurp(form.curp, form.fecha_nacimiento, curpGuardada) && (
                <span style={msgError}>{errorCurp(form.curp, form.fecha_nacimiento, curpGuardada)}</span>
              )}
              {esCurpTemporal(form.curp) && form.curp === curpGuardada && (
                <span style={{ fontSize: 12, color: "#b45309" }}>CURP temporal del sistema anterior: captura la real cuando la tengas.</span>
              )}
              {verificandoCurp && (
                <span style={{ fontSize: 12, color: "#94a3b8" }}>Verificando…</span>
              )}
            </Campo>
          </div>

          {curpDuplicado && (
            <div style={{
              marginTop: 16, padding: "12px 16px", borderRadius: 8,
              background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e",
              display: "flex", flexDirection: "column", gap: 8,
            }}>
              <div>
                ⚠️ Ya existe un paciente con este CURP: <strong>{curpDuplicado.nombre} {curpDuplicado.ap_pat} {curpDuplicado.ap_mat || ""}</strong>.{" "}
                <Link to={`/renaced/pacientes/${curpDuplicado.id}`} target="_blank" style={{ color: "#92400e", textDecoration: "underline" }}>
                  Ver expediente existente
                </Link>
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={confirmaCurpDuplicado}
                  onChange={(e) => setConfirmaCurpDuplicado(e.target.checked)}
                />
                Confirmo que es un paciente distinto y quiero registrarlo de todas formas
              </label>
            </div>
          )}
        </div>

        {/* ── Datos Socioeconómicos ────────────────────────────────────────── */}
        <div className="card" style={{ marginTop: 16 }}>
          <h3 style={{ margin: "0 0 16px", fontSize: "0.9rem", color: "#6366f1" }}>
            Datos Socioeconómicos
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16 }}>
            <Campo label="Nivel Educativo" name="nivel_educativo_id">
              <select name="nivel_educativo_id" value={form.nivel_educativo_id} onChange={cambiar}>
                <option value="">— Seleccionar —</option>
                {[
                  [13,"Preescolar"],[2,"Primaria incompleta"],[3,"Primaria completa"],
                  [4,"Secundaria incompleta"],[5,"Secundaria completa"],[6,"Preparatoria"],
                  [7,"Técnica"],[12,"Técnico superior"],[11,"Profesionista"],
                  [8,"Licenciatura"],[9,"Posgrado"],[1,"Sin escolaridad"],[10,"No aplica"],
                ].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Campo>
            <Campo label="Nivel de Ingresos" name="nivel_ingresos_id">
              <select name="nivel_ingresos_id" value={form.nivel_ingresos_id} onChange={cambiar}>
                <option value="">— Seleccionar —</option>
                {[
                  [1,"Menos de 1 salario mínimo"],[2,"1 salario mínimo"],
                  [3,"2-3 salarios mínimos"],[4,"4-6 salarios mínimos"],
                  [5,"7-10 salarios mínimos"],[6,"Más de 10 salarios mínimos"],
                  [7,"No especificado"],[8,"No aplica"],[9,"Extranjero"],
                  [10,"Pensionado/Jubilado"],
                ].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Campo>
          </div>
        </div>

        {/* ── Domicilio ────────────────────────────────────────────────────── */}
        <div className="card" style={{ marginTop: 16 }}>
          <h3 style={{ margin: "0 0 16px", fontSize: "0.9rem", color: "#6366f1" }}>
            Domicilio
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 16 }}>
            <Campo label="Estado de Residencia" name="estado_residencia">
              <select name="estado_residencia" value={form.estado_residencia} onChange={cambiar}>
                <option value="">— Seleccionar —</option>
                {ESTADOS_MX.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
              </select>
            </Campo>
            <Campo label="Colonia" name="colonia">
              <ColoniaCombo
                estado={form.estado_residencia}
                value={form.colonia}
                onChange={cambiar}
                onElegir={(o) => setForm((f) => ({ ...f, colonia: o.colonia, codigo_postal: o.cp }))}
              />
            </Campo>
            <Campo label="Calle y Número" name="calle_num" colSpan={2} value={form.calle_num} onChange={cambiar} />
            <Campo label="Código Postal" name="codigo_postal">
              <input
                type="text"
                name="codigo_postal"
                value={form.codigo_postal}
                onChange={cambiar}
                maxLength={5}
                pattern="[0-9]{5}"
              />
            </Campo>
          </div>
        </div>

        {/* ── Contacto ─────────────────────────────────────────────────────── */}
        <div className="card" style={{ marginTop: 16 }}>
          <h3 style={{ margin: "0 0 16px", fontSize: "0.9rem", color: "#6366f1" }}>
            Contacto
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16 }}>
            <Campo label="Teléfono(s)" name="telefonos" value={form.telefonos} onChange={cambiar} />
            <Campo label="Email" name="email" type="email" value={form.email} onChange={cambiar} />
          </div>
        </div>

        {/* ── Lugar de Atención ────────────────────────────────────────────── */}
        <div className="card" style={{ marginTop: 16 }}>
          <h3 style={{ margin: "0 0 16px", fontSize: "0.9rem", color: "#6366f1" }}>
            Lugar de Atención
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16 }}>
            <Campo label="¿Cuenta con seguro médico?" name="seguro_medico_id">
              <select name="seguro_medico_id" value={form.seguro_medico_id} onChange={cambiar}>
                <option value="">— Seleccionar —</option>
                {[
                  [1,"IMSS"],[2,"ISSSTE"],[3,"SSA/INSABI"],[4,"PEMEX"],
                  [5,"SEDENA"],[6,"SEMAR"],[7,"Privado"],[8,"Sin seguro"],
                  [9,"Otro"],[10,"IMSS Bienestar"],
                ].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Campo>
            {unidades.admin ? (
              <Campo label="Unidad médica (clínica)" name="unidad_servicio_id">
                <select name="unidad_servicio_id" value={form.unidad_servicio_id} onChange={cambiar}>
                  <option value="">— Seleccionar —</option>
                  {unidades.lista.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}
                </select>
                {form.unidad_servicio_id && (
                  <span style={{ fontSize: 12, color: "#64748b" }}>
                    Clave establecimiento: <span style={{ fontFamily: "monospace" }}>
                      {unidades.lista.find((u) => String(u.id) === String(form.unidad_servicio_id))?.establecimiento_cve || "—"}
                    </span>
                  </span>
                )}
              </Campo>
            ) : unidades.lista[0] && (
              <Campo label="Unidad médica (clínica)" name="unidad_servicio_id">
                <input type="text" value={unidades.lista[0].nombre} disabled />
              </Campo>
            )}
            <Campo label="Médico tratante o supervisor" name="medico_curp">
              <select name="medico_curp" value={form.medico_curp} onChange={cambiar}>
                <option value="">— Seleccionar —</option>
                {medicos.map((m) => <option key={m.curp} value={m.curp}>{m.nombre}</option>)}
              </select>
            </Campo>
          </div>
        </div>

        {/* ── Consentimientos ──────────────────────────────────────────────── */}
        <div className="card" style={{ marginTop: 16 }}>
          <h3 style={{ margin: "0 0 16px", fontSize: "0.9rem", color: "#6366f1" }}>
            Consentimientos
          </h3>
          <p style={{ margin: "-8px 0 14px", fontSize: 12.5, color: "#64748b" }}>
            Adjunta el PDF o la foto del documento firmado: al guardar queda marcado como firmado.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
            {[["aviso", "Aviso de privacidad firmado"], ["consentimiento", "Consentimiento informado firmado"]].map(([tipo, titulo]) => {
              const elegido = archivos[tipo];
              const previo = consentActual?.[tipo];
              const estado = elegido ? `Se subirá: ${elegido.name}`
                : previo?.disponible ? "Firmado · archivo cargado"
                : previo?.firmado ? "Marcado como firmado, sin documento digitalizado"
                : "Sin documento";
              const ok = elegido || previo?.disponible;
              const color = ok ? "#16a34a" : "#6366f1";
              return (
                <div key={tipo} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "#0f172a" }}>{titulo}</div>
                  <label
                    style={{
                      display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", cursor: "pointer",
                      border: `2px dashed ${ok ? "#86efac" : "#c7d2fe"}`, borderRadius: 12,
                      background: ok ? "#f0fdf4" : "#f5f3ff", transition: "background .15s, border-color .15s",
                    }}
                  >
                    <span style={{
                      width: 40, height: 40, borderRadius: 10, flexShrink: 0, display: "grid", placeItems: "center",
                      background: ok ? "#dcfce7" : "#e0e7ff", color,
                    }}>
                      {ok ? <FiCheckCircle size={20} /> : <FiUploadCloud size={20} />}
                    </span>
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: "block", fontWeight: 700, fontSize: 13.5, color }}>
                        {elegido || previo?.archivo ? "Cambiar archivo" : "Adjuntar archivo"}
                      </span>
                      <span style={{ display: "block", fontSize: 12.5, color: ok ? "#166534" : "#64748b", wordBreak: "break-word" }}>
                        {estado}
                      </span>
                      {!ok && <span style={{ display: "block", fontSize: 11.5, color: "#94a3b8" }}>PDF, JPG o PNG</span>}
                    </span>
                    <input
                      type="file" hidden accept="application/pdf,image/jpeg,image/png"
                      onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) setArchivos((a) => ({ ...a, [tipo]: f })); }}
                    />
                  </label>
                  {elegido && (
                    <button type="button" onClick={() => setArchivos((a) => ({ ...a, [tipo]: null }))}
                      style={{ alignSelf: "flex-start", background: "none", border: "none", color: "#dc2626", fontSize: 12.5, cursor: "pointer", padding: 0 }}>
                      Quitar archivo
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Estatus (solo edición) ───────────────────────────────────────── */}
        {esEdicion && (
          <div className="card" style={{ marginTop: 16 }}>
            <h3 style={{ margin: "0 0 16px", fontSize: "0.9rem", color: "#6366f1" }}>
              Estatus del Paciente
            </h3>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              {ESTATUS.map(({ id, label, color }) => (
                <label
                  key={id}
                  style={{
                    display: "flex", alignItems: "center", gap: 8, cursor: "pointer",
                    padding: "8px 16px", borderRadius: 8, border: "1.5px solid",
                    borderColor: String(form.estatus_id) === String(id) ? color : "#e2e8f0",
                    background: String(form.estatus_id) === String(id) ? `${color}18` : "#fff",
                    fontWeight: String(form.estatus_id) === String(id) ? 600 : 400,
                    color: String(form.estatus_id) === String(id) ? color : "#64748b",
                    transition: "all 0.15s",
                  }}
                >
                  <input
                    type="radio"
                    name="estatus_id"
                    value={id}
                    checked={String(form.estatus_id) === String(id)}
                    onChange={cambiar}
                    style={{ accentColor: color }}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div style={{
            marginTop: 16, padding: "12px 16px", borderRadius: 8,
            background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626",
          }}>
            {error}
          </div>
        )}

        <div style={{ display: "flex", gap: 12, marginTop: 20, justifyContent: "flex-end" }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => navigate("/renaced/pacientes")}
            disabled={guardando}
          >
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={guardando}>
            {guardando ? "Guardando…" : esEdicion ? "Actualizar" : "Registrar Paciente"}
          </button>
        </div>
      </form>

      {exito && (
        <SuccessModal
          titulo={esEdicion ? "Paciente actualizado" : "Paciente registrado"}
          mensaje={`${esEdicion ? "El paciente se actualizó" : "El paciente se registró"} correctamente en RENACED.${avisoSubida ? " " + avisoSubida : ""}`}
          onClose={() => navigate("/renaced/pacientes")}
        />
      )}
    </RenacedLayout>
  );
}
