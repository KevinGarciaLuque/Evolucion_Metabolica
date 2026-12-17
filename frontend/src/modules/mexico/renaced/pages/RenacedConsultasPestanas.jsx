// Consultas en pestañas: varios pacientes abiertos a la vez, como en el navegador.
// Cada pestaña visitada sigue montada (solo se oculta), así conserva lo escrito al cambiar de una a otra.
import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { FiPlus, FiX } from "react-icons/fi";
import RenacedLayout from "../components/RenacedLayout";
import BuscarPacienteModal from "../components/BuscarPacienteModal";
import ConsultaPaciente from "./RenacedConsultasClinical";
import { useRenacedAuth } from "../context/RenacedAuthContext";
import { getMisBorradores } from "../api/renacedApi";

const leer = (clave) => {
  try { return JSON.parse(localStorage.getItem(clave)) || []; } catch { return []; }
};

export default function RenacedConsultasPestanas() {
  const { pacienteId } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { usuario } = useRenacedAuth();
  const clave = `renaced_pestanas_${usuario?.id ?? "x"}`; // cada usuario tiene las suyas

  const [pestanas, setPestanas] = useState(() => leer(clave));
  const [visitadas, setVisitadas] = useState([]);
  const [edicion, setEdicion] = useState({});       // { pacienteId: consultaId que se está corrigiendo }
  const [borradores, setBorradores] = useState({}); // { pacienteId: true } para marcar la pestaña
  const [buscar, setBuscar] = useState(false);

  useEffect(() => { localStorage.setItem(clave, JSON.stringify(pestanas)); }, [pestanas]);

  useEffect(() => {
    getMisBorradores().then((r) => setBorradores(Object.fromEntries(r.data.map((b) => [String(b.paciente_id), true])))).catch(() => {});
  }, []);

  useEffect(() => {
    setPestanas((l) => (l.some((p) => p.id === pacienteId) ? l : [...l, { id: pacienteId, nombre: "" }]));
    setVisitadas((l) => (l.includes(pacienteId) ? l : [...l, pacienteId]));
  }, [pacienteId]);

  // "?editar=123" (botón Editar del historial) abre esa consulta en la pestaña del paciente
  const editar = params.get("editar");
  useEffect(() => {
    if (!editar) return;
    setEdicion((e) => ({ ...e, [pacienteId]: editar }));
    setParams({}, { replace: true });
  }, [editar, pacienteId]);

  const nombrar = (id, nombre) => setPestanas((l) => l.map((p) => (p.id === id ? { ...p, nombre } : p)));
  const abrir = (id) => { setBuscar(false); navigate(`/renaced/consultas/${id}`); };

  function cerrar(id) {
    if (edicion[id] && !window.confirm("Hay una consulta abierta en edición en esta pestaña. ¿Cerrarla sin guardar los cambios?")) return;
    const i = pestanas.findIndex((p) => p.id === id);
    const resto = pestanas.filter((p) => p.id !== id);
    setPestanas(resto);
    setVisitadas((l) => l.filter((x) => x !== id));
    setEdicion(({ [id]: _, ...otras }) => otras);
    if (id !== pacienteId) return;
    const vecina = resto[Math.min(i, resto.length - 1)];
    if (vecina) return navigate(`/renaced/consultas/${vecina.id}`);
    localStorage.setItem(clave, "[]"); // la pantalla se va antes de que corra el efecto que las guarda
    navigate("/renaced/consultas");
  }

  return (
    <RenacedLayout>
      <div role="tablist" style={{ display: "flex", alignItems: "flex-end", gap: 2, overflowX: "auto", borderBottom: "1px solid #cbd5e1", marginBottom: 16, paddingTop: 2 }}>
        {pestanas.map((p) => {
          const activa = p.id === pacienteId;
          return (
            <div key={p.id} style={{
              display: "flex", alignItems: "center", gap: 6, padding: "0 6px 0 12px", height: 38, flex: "0 1 240px", minWidth: 150,
              border: "1px solid #cbd5e1", borderBottom: "none", borderRadius: "10px 10px 0 0",
              background: activa ? "#fff" : "#e2e8f0",
            }}>
              <button type="button" role="tab" aria-selected={activa} onClick={() => abrir(p.id)} title={p.nombre} style={{
                flex: 1, minWidth: 0, border: "none", background: "none", cursor: "pointer", textAlign: "left", height: "100%",
                fontSize: 13, fontWeight: activa ? 700 : 500, color: activa ? "#0f172a" : "#475569",
                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              }}>
                {borradores[p.id] && <span title="Tiene un borrador sin finalizar" style={{ color: "#f59e0b", marginRight: 5 }}>●</span>}
                {p.nombre || "Paciente"}
              </button>
              <button type="button" aria-label={`Cerrar ${p.nombre || "pestaña"}`} onClick={() => cerrar(p.id)} style={{ border: "none", background: "none", cursor: "pointer", color: "#64748b", display: "flex", padding: 4 }}>
                <FiX size={14} />
              </button>
            </div>
          );
        })}
        <button type="button" onClick={() => setBuscar(true)} title="Abrir otro paciente" aria-label="Abrir otro paciente"
          style={{ border: "none", background: "none", cursor: "pointer", color: "#475569", display: "flex", padding: 10 }}>
          <FiPlus size={18} />
        </button>
      </div>

      {visitadas.map((id) => (
        <div key={id} style={{ display: id === pacienteId ? undefined : "none" }}>
          <ConsultaPaciente
            pacienteId={id}
            editar={edicion[id] || null}
            onFinEdicion={() => setEdicion(({ [id]: _, ...otras }) => otras)}
            onNombre={(nombre) => nombrar(id, nombre)}
            onBorrador={(hay) => setBorradores((b) => ({ ...b, [id]: hay }))}
          />
        </div>
      ))}

      {buscar && <BuscarPacienteModal abiertos={pestanas.map((p) => p.id)} onElegir={abrir} onCerrar={() => setBuscar(false)} />}
    </RenacedLayout>
  );
}
