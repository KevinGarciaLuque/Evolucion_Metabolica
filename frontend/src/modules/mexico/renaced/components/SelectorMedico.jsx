import { useState } from "react";

const limpiar = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Médico de la consulta: propone el del usuario y deja elegir otro, con buscador y aviso. */
export default function SelectorMedico({ medicos, propio, valor, onChange }) {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const elegido = medicos.find((m) => m.curp === valor) || (propio?.curp === valor ? propio : null);
  const ajeno = !!valor && valor !== propio?.curp;

  const q = limpiar(busqueda);
  const filtrados = medicos.filter((m) => limpiar(`${m.nombre} ${m.especialidad || ""}`).includes(q));
  const grupos = [
    ["Clínica del paciente", filtrados.filter((m) => m.de_la_clinica)],
    ["Otros médicos", filtrados.filter((m) => !m.de_la_clinica)],
  ];

  const elegir = (curp) => { onChange(curp); setAbierto(false); setBusqueda(""); };

  return (
    <div style={{ marginTop: 2 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span>Médico de la consulta:</span>
        <button
          type="button"
          aria-expanded={abierto}
          onClick={() => setAbierto(!abierto)}
          style={{ border: `1px solid ${ajeno ? "#f59e0b" : "#cbd5e1"}`, background: "#fff", borderRadius: 8, padding: "4px 10px", fontSize: 12.5, fontWeight: 700, color: "#0f172a", cursor: "pointer" }}
        >
          {elegido?.nombre || "Sin médico"} ▾
        </button>
        {ajeno && propio && (
          <button type="button" onClick={() => elegir(propio.curp)} style={{ background: "none", border: "none", color: "#6366f1", cursor: "pointer", fontSize: 12, fontWeight: 600, padding: 0 }}>
            Volver a mi nombre
          </button>
        )}
      </div>

      {abierto && (
        <div
          onKeyDown={(e) => e.key === "Escape" && setAbierto(false)}
          style={{ marginTop: 6, maxWidth: 420, background: "#fff", border: "1px solid #cbd5e1", borderRadius: 10, boxShadow: "0 8px 24px rgba(15,23,42,.12)", padding: 8 }}
        >
          <input type="search" autoFocus value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar médico…" aria-label="Buscar médico" style={{ width: "100%" }} />
          <div style={{ maxHeight: 240, overflow: "auto", marginTop: 6 }}>
            {grupos.map(([titulo, lista]) => lista.length > 0 && (
              <div key={titulo}>
                <div style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", color: "#94a3b8", padding: "6px 8px 2px" }}>{titulo}</div>
                {lista.map((m) => (
                  <button
                    key={m.curp}
                    type="button"
                    onClick={() => elegir(m.curp)}
                    style={{ display: "block", width: "100%", textAlign: "left", border: "none", borderRadius: 6, padding: "6px 8px", cursor: "pointer", fontSize: 13, background: m.curp === valor ? "#eef2ff" : "transparent", color: "#0f172a" }}
                  >
                    {m.nombre}{m.curp === propio?.curp ? " (tú)" : ""}
                    {m.clinica && !m.de_la_clinica && <span style={{ color: "#94a3b8" }}> · {m.clinica}</span>}
                  </button>
                ))}
              </div>
            ))}
            {!filtrados.length && <div style={{ padding: 8, fontSize: 13, color: "#94a3b8" }}>Sin resultados</div>}
          </div>
        </div>
      )}

      {ajeno && (
        <div role="alert" style={{ marginTop: 6, maxWidth: 420, background: "#fffbeb", border: "1px solid #fcd34d", color: "#92400e", borderRadius: 8, padding: "6px 10px", fontSize: 12.5 }}>
          ⚠ Vas a registrar esta consulta a nombre de otro médico.
        </div>
      )}
    </div>
  );
}
