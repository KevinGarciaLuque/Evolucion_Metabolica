// Botón "+" de las pestañas de consulta: elegir otro paciente.
import { useEffect, useState } from "react";
import { getPacientes } from "../api/renacedApi";
import { nombrePaciente } from "../utils/perfiles";

export default function BuscarPacienteModal({ abiertos, onElegir, onCerrar }) {
  const [texto, setTexto] = useState("");
  const [lista, setLista] = useState(null);

  useEffect(() => {
    let vigente = true;
    const t = setTimeout(() => {
      getPacientes({ page: 1, limit: 10, ...(texto.trim() ? { busqueda: texto.trim() } : {}) })
        .then((r) => vigente && setLista(r.data.data))
        .catch(() => vigente && setLista([]));
    }, 300);
    return () => { vigente = false; clearTimeout(t); };
  }, [texto]);

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === "Escape" && onCerrar()}>
        <h3>Abrir otro paciente</h3>
        <input autoFocus type="text" value={texto} onChange={(e) => setTexto(e.target.value)}
          placeholder="Nombre, apellido, CURP, expediente o folio…" style={{ width: "100%", boxSizing: "border-box", margin: "8px 0" }} />
        <div style={{ maxHeight: 320, overflowY: "auto" }}>
          {!lista && <div className="loading">Buscando…</div>}
          {lista?.length === 0 && <div style={{ color: "#64748b", padding: 10 }}>No se encontraron pacientes</div>}
          {lista?.map((p) => (
            <button key={p.id} type="button" onClick={() => onElegir(String(p.id))} style={{
              display: "flex", justifyContent: "space-between", gap: 10, width: "100%", padding: "10px 8px", cursor: "pointer",
              border: "none", borderBottom: "1px solid #f1f5f9", background: "none", textAlign: "left", fontSize: 14,
            }}>
              <span>{nombrePaciente(p)}</span>
              {abiertos.includes(String(p.id)) && <span style={{ color: "#6366f1", fontSize: 12 }}>abierto</span>}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
          <button type="button" className="btn btn-outline" onClick={onCerrar}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}
