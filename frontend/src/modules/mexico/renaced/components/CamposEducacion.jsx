import { useState } from "react";

// Temas de la sesión educativa (se pueden marcar varios) y quién la dio
const GRUPOS = [
  ["Alimentación", ["Conteo de carbohidratos", "Índice glucémico", "Plato saludable", "Lectura de etiquetas", "Colaciones",
    "Grasas y proteínas", "Alcohol y alimentos"]],
  ["Insulina", ["Ajuste de dosis de insulina", "Relación insulina-carbohidratos y factor de corrección", "Técnica de aplicación y rotación de sitios",
    "Almacenamiento de insulina"]],
  ["Monitoreo y tecnología", ["Uso del glucómetro", "Monitoreo continuo de glucosa", "Uso de microinfusora"]],
  ["Urgencias", ["Tratamiento de hipoglucemias", "Uso de glucagón", "Hiperglucemia y cetonas", "Días de enfermedad"]],
  ["Vida diaria", ["Ejercicio", "Cuidado de los pies", "Escuela y trabajo", "Viajes", "Apoyo emocional", "Embarazo y salud sexual"]],
];
const OTRA = "__otra__";
export const TEMAS_CATALOGO = new Set(GRUPOS.flatMap(([, lista]) => lista));

export function TemasEducacion({ temas = [], otro = "", onChange }) {
  const alternar = (t) => onChange({ temas: temas.includes(t) ? temas.filter((x) => x !== t) : [...temas, t], otro });

  return (
    <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: "12px 14px" }}>
      <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 10 }}>
        Temas <span style={{ fontWeight: 400, color: "#94a3b8" }}>puede marcar varios{temas.length ? ` · ${temas.length} marcados` : ""}</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14 }}>
        {GRUPOS.map(([grupo, lista]) => (
          <div key={grupo}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#f97316", marginBottom: 4 }}>{grupo}</div>
            {lista.map((t) => (
              <label key={t} style={{ display: "flex", alignItems: "flex-start", gap: 7, fontSize: 13, padding: "3px 0", cursor: "pointer", fontWeight: 400 }}>
                <input type="checkbox" checked={temas.includes(t)} onChange={() => alternar(t)} style={{ marginTop: 3 }} /> {t}
              </label>
            ))}
          </div>
        ))}
      </div>
      <input type="text" value={otro} maxLength={200} placeholder="Otro tema (escríbelo)" style={{ marginTop: 10, width: "100%" }}
        onChange={(e) => onChange({ temas, otro: e.target.value })} />
    </div>
  );
}

export function SelectorEducador({ medicos, valor, onChange }) {
  const [otra, setOtra] = useState(false);
  const enLista = medicos.some((m) => m.nombre === valor);
  const escribir = otra || (!!valor && !enLista);
  const opciones = (deLaClinica) => medicos.filter((m) => m.de_la_clinica === deLaClinica)
    .map((m) => <option key={m.curp} value={m.nombre}>{m.nombre}</option>);

  return (
    <>
      <select value={escribir ? OTRA : valor} onChange={(e) => {
        setOtra(e.target.value === OTRA);
        onChange(e.target.value === OTRA ? "" : e.target.value);
      }}>
        <option value="">Seleccionar</option>
        <optgroup label="Clínica del paciente">{opciones(true)}</optgroup>
        <optgroup label="Otros médicos">{opciones(false)}</optgroup>
        <option value={OTRA}>Otra persona (escribir nombre)</option>
      </select>
      {escribir && (
        <input type="text" value={valor} maxLength={100} placeholder="Nombre del educador" style={{ marginTop: 6 }}
          onChange={(e) => onChange(e.target.value)} />
      )}
    </>
  );
}
