import { HORARIOS, SIMPLES, SISTEMAS } from "../utils/parametrosInsulina";

const caja = { border: "1px solid #e2e8f0", borderRadius: 10, padding: "10px 12px" };
const titulo = { fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 8 };
const rejilla = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 12 };

// RIC, factor de corrección y metas por horario, más los límites de la microinfusora
export default function ParametrosInsulina({ valor = {}, onChange }) {
  const filasDe = (clave) => (valor[clave]?.length ? valor[clave] : [{ hora: "00:00", valor: "" }]);
  const cambiarFila = (clave, i, campo, dato) =>
    onChange({ ...valor, [clave]: filasDe(clave).map((f, k) => (k === i ? { ...f, [campo]: dato } : f)) });

  const simple = (s) => (
    <div key={s.clave} className="form-group" style={{ margin: 0 }}>
      <label style={{ fontSize: 12 }}>{s.nombre}</label>
      {s.clave === "sistema" ? (
        <select value={valor.sistema || ""} onChange={(e) => onChange({ ...valor, sistema: e.target.value })}>
          <option value="">— Seleccionar —</option>
          {SISTEMAS.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      ) : (
        <input inputMode="decimal" placeholder={`Ej. ${s.ejemplo}`} value={valor[s.clave] || ""}
          onChange={(e) => onChange({ ...valor, [s.clave]: e.target.value.replace(",", ".") })} />
      )}
    </div>
  );

  return (
    <div>
      <div style={rejilla}>
        {HORARIOS.map((h) => (
          <div key={h.clave} style={caja}>
            <div style={titulo}>{h.nombre}</div>
            {filasDe(h.clave).map((f, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6, fontSize: 13 }}>
                <input type="time" aria-label="Desde la hora" value={f.hora} style={{ width: 104 }}
                  onChange={(e) => cambiarFila(h.clave, i, "hora", e.target.value)} />
                {h.antes && <span style={{ whiteSpace: "nowrap" }}>{h.antes}</span>}
                <input aria-label={h.nombre} placeholder={h.ejemplo} value={f.valor} style={{ minWidth: 0, flex: 1 }}
                  onChange={(e) => cambiarFila(h.clave, i, "valor", e.target.value)} />
                <span style={{ color: "#94a3b8" }}>{h.despues}</span>
                {i > 0 && (
                  <button type="button" className="btn btn-secondary btn-sm" title="Quitar horario"
                    onClick={() => onChange({ ...valor, [h.clave]: filasDe(h.clave).filter((_, k) => k !== i) })}>×</button>
                )}
              </div>
            ))}
            <button type="button" className="btn btn-secondary btn-sm"
              onClick={() => onChange({ ...valor, [h.clave]: [...filasDe(h.clave), { hora: "", valor: "" }] })}>+ Otro horario</button>
          </div>
        ))}
      </div>
      <div style={{ ...rejilla, gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", marginTop: 12 }}>
        {SIMPLES.filter((s) => !s.bomba).map(simple)}
      </div>
      <div style={{ ...titulo, marginTop: 14 }}>Solo si usa microinfusora</div>
      <div style={{ ...rejilla, gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" }}>
        {SIMPLES.filter((s) => s.bomba).map(simple)}
      </div>
    </div>
  );
}
