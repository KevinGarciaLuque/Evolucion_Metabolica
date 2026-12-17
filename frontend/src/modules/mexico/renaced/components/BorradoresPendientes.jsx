// Consultas que el usuario dejó en borrador (se muestran al entrar a Consultas).
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMisBorradores } from "../api/renacedApi";

export default function BorradoresPendientes() {
  const [lista, setLista] = useState([]);
  useEffect(() => { getMisBorradores().then((r) => setLista(r.data)).catch(() => {}); }, []);
  if (!lista.length) return null;

  return (
    <div className="card" style={{ borderLeft: "4px solid #f59e0b", marginBottom: 16 }}>
      <h3 style={{ margin: "0 0 10px", fontSize: "0.9rem" }}>Consultas en borrador ({lista.length})</h3>
      {lista.map((b) => (
        <div key={b.paciente_id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "7px 0", borderTop: "1px solid #f1f5f9", fontSize: 14 }}>
          <span>
            <strong>{b.nombre}</strong>
            <span style={{ color: "#64748b" }}>{b.fecha ? ` · consulta del ${String(b.fecha).slice(0, 10)}` : ""}</span>
          </span>
          <Link to={`/renaced/consultas/${b.paciente_id}`} className="btn btn-secondary btn-sm">Continuar</Link>
        </div>
      ))}
    </div>
  );
}
