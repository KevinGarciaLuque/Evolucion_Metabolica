import { useEffect, useState } from "react";
import { getTratamiento } from "../api/renacedApi";

// Antidiabéticos: [id en cat_antidiabetico, nombre]. Se guardan en tratamiento_oral.
const ANTIDIABETICOS = [
  ["1", "Metformina"], ["8", "Inhibidores DPP-4"], ["9", "Inhibidores SGLT2"], ["20", "Inhibidores SGLT1/2"],
  ["7", "Agonistas del receptor GLP-1"], ["21", "Agonistas duales GIP/GLP-1"], ["22", "Análogos de amilina (pramlintida)"],
  ["2", "Sulfonilureas"], ["5", "Glitazonas"],
];
const OTRO_ANTIDIABETICO = ["10", "Otro antidiabético"]; // solo aparece si lo trajo un PDF

// Medicamentos que no son antidiabéticos: se guardan por nombre en "Otros medicamentos"
const GRUPOS = [
  ["Lípidos", ["Estatinas", "Ezetimiba", "Fibratos"]],
  ["Neuropatía: gabapentinoides", ["Pregabalina", "Gabapentina"]],
  ["Neuropatía: antidepresivos duales (IRSN)", ["Duloxetina", "Venlafaxina"]],
  ["Neuropatía: antidepresivos tricíclicos", ["Amitriptilina", "Nortriptilina", "Imipramina"]],
  ["Neuropatía: anticonvulsivantes", ["Carbamazepina", "Oxcarbazepina", "Lacosamida", "Lamotrigina"]],
  ["Neuropatía: opioides", ["Tramadol", "Tapentadol"]],
  ["Neuropatía: tópicos", ["Capsaicina tópica", "Lidocaína tópica"]],
  ["Neuropatía: otros", ["Ácido alfa lipoico", "Benfotiamina", "Epalrestat"]],
];

const titulo = { fontSize: 12, fontWeight: 700, color: "#475569", margin: "12px 0 6px" };
const rejilla = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 6 };

function Casilla({ marcada, enCurso, onChange, children }) {
  return (
    <label style={{
      display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, padding: "7px 10px", borderRadius: 8, margin: 0,
      border: `1px solid ${marcada || enCurso ? "#93c5fd" : "#e2e8f0"}`,
      background: enCurso ? "#f1f5f9" : marcada ? "#eff6ff" : "#fff", cursor: enCurso ? "default" : "pointer",
    }}>
      <input type="checkbox" checked={marcada || enCurso} disabled={enCurso} onChange={onChange} style={{ width: "auto", margin: 0 }} />
      <span>{children}</span>
      {enCurso && <span style={{ marginLeft: "auto", fontSize: 11, color: "#166534", fontWeight: 600 }}>En curso</span>}
    </label>
  );
}

/**
 * Selección múltiple del tratamiento no insulínico.
 * `orales` = [{antidiabetico_id, dosis_mg, frecuencia}], `otros` = [{descripcion, dosis}].
 * Lo que el paciente ya toma sale marcado "En curso"; para suspenderlo se finaliza en el historial.
 */
export default function TratamientoNoInsulinico({ pacienteId, orales, otros, onOrales, onOtros }) {
  const [actuales, setActuales] = useState({ orales: new Set(), otros: new Set() });
  const [conOtro, setConOtro] = useState(false);

  useEffect(() => {
    getTratamiento(pacienteId).then(({ data }) => {
      const vigente = (r) => !r.fecha_fin && Number(r.activo) === 1;
      setActuales({
        orales: new Set((data.orales || []).filter(vigente).map((o) => String(o.antidiabetico_id))),
        otros: new Set((data.otros || []).filter(vigente).map((o) => String(o.descripcion).toLowerCase())),
      });
    }).catch(() => {});
  }, [pacienteId]);

  const oral = (id) => orales.find((o) => String(o.antidiabetico_id) === id);
  const marcarOral = (id) => onOrales(oral(id)
    ? orales.filter((o) => String(o.antidiabetico_id) !== id)
    : [...orales.filter((o) => o.antidiabetico_id), { antidiabetico_id: id, dosis_mg: "", frecuencia: "" }]);
  const cambiarOral = (id, campo, v) => onOrales(orales.map((o) => (String(o.antidiabetico_id) === id ? { ...o, [campo]: v } : o)));

  const otro = (nombre) => otros.find((o) => !o.libre && o.descripcion === nombre);
  const marcarOtro = (nombre) => onOtros(otro(nombre)
    ? otros.filter((o) => o !== otro(nombre))
    : [...otros, { descripcion: nombre, dosis: "" }]);
  const libre = otros.find((o) => o.libre);
  const cambiarLibre = (campo, v) => onOtros([
    ...otros.filter((o) => !o.libre), { descripcion: "", dosis: "", ...libre, [campo]: v, libre: true },
  ]);

  const lista = oral(OTRO_ANTIDIABETICO[0]) ? [...ANTIDIABETICOS, OTRO_ANTIDIABETICO] : ANTIDIABETICOS;
  const elegidos = [...lista.filter(([id]) => oral(id)), ...otros.filter((o) => !o.libre).map((o) => [null, o.descripcion])];

  return (
    <div>
      <p style={{ fontSize: 13, color: "#475569", margin: "0 0 8px" }}>
        ¿Recibe actualmente alguno de los siguientes medicamentos? <span style={{ color: "#94a3b8" }}>Selección múltiple</span>
      </p>
      <div style={rejilla}>
        {lista.map(([id, nombre]) => (
          <Casilla key={id} marcada={!!oral(id)} enCurso={actuales.orales.has(id)} onChange={() => marcarOral(id)}>{nombre}</Casilla>
        ))}
        <Casilla marcada={conOtro} onChange={() => { setConOtro(!conOtro); if (conOtro) onOtros(otros.filter((o) => !o.libre)); }}>Otros</Casilla>
      </div>

      {conOtro && (
        <div style={{ ...rejilla, marginTop: 8 }}>
          <input type="text" aria-label="Otro medicamento" placeholder="Nombre del medicamento" value={libre?.descripcion || ""} onChange={(e) => cambiarLibre("descripcion", e.target.value)} />
          <input type="text" aria-label="Dosis del otro medicamento" placeholder="Dosis" value={libre?.dosis || ""} onChange={(e) => cambiarLibre("dosis", e.target.value)} />
        </div>
      )}

      {GRUPOS.map(([grupo, medicamentos]) => (
        <div key={grupo}>
          <div style={titulo}>{grupo}</div>
          <div style={rejilla}>
            {medicamentos.map((m) => (
              <Casilla key={m} marcada={!!otro(m)} enCurso={actuales.otros.has(m.toLowerCase())} onChange={() => marcarOtro(m)}>{m}</Casilla>
            ))}
          </div>
        </div>
      ))}

      {elegidos.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <div style={titulo}>Dosis de lo seleccionado (opcional)</div>
          {elegidos.map(([id, nombre]) => (
            <div key={id || nombre} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 8, alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{nombre}</span>
              {id ? (
                <>
                  <input type="number" step="0.01" min="0" aria-label={`Dosis de ${nombre} en mg`} placeholder="Dosis (mg)" value={oral(id).dosis_mg} onChange={(e) => cambiarOral(id, "dosis_mg", e.target.value)} />
                  <input type="text" aria-label={`Frecuencia de ${nombre}`} placeholder="Frecuencia, ej. cada 12 h" value={oral(id).frecuencia} onChange={(e) => cambiarOral(id, "frecuencia", e.target.value)} />
                </>
              ) : (
                <input type="text" aria-label={`Dosis de ${nombre}`} placeholder="Dosis y frecuencia" value={otro(nombre).dosis} onChange={(e) => onOtros(otros.map((o) => (o === otro(nombre) ? { ...o, dosis: e.target.value } : o)))} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
