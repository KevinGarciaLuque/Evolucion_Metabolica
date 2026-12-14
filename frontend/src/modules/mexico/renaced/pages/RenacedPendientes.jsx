// Lista de trabajo por médico: pacientes activos a los que les falta algún seguimiento.
// El médico de un paciente es quien atendió su última consulta.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import RenacedLayout from "../components/RenacedLayout";
import { getPendientes } from "../api/renacedApi";

const PERIODOS = [["12", "Vistos en el último año"], ["24", "Vistos en los últimos 2 años"], ["0", "Todos, sin importar cuándo"]];
const fecha = (v) => (v ? String(v).slice(0, 10).split("-").reverse().join("/") : "Sin consultas");

export default function RenacedPendientes() {
  const navigate = useNavigate();
  const [filtros, setFiltros] = useState({ medico: "", meses: "24", pendiente: "", pagina: 1 });
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError("");
    getPendientes(filtros)
      .then((r) => { if (vigente) setDatos(r.data); })
      .catch((e) => { if (vigente) setError(e.response?.data?.error || "No se pudieron cargar los pendientes"); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [filtros]);

  const cambiar = (cambios) => setFiltros((f) => ({ ...f, pagina: 1, ...cambios }));
  const paginas = datos ? Math.max(1, Math.ceil(datos.total / datos.limite)) : 1;

  return (
    <RenacedLayout>
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ margin: 0, fontSize: "1.4rem", fontWeight: 800, color: "#0f172a" }}>Pendientes de seguimiento</h1>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: "#94a3b8" }}>
          Pacientes activos con algo por revisar. Cada paciente aparece con el médico que atendió su última consulta.
        </p>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
          <select aria-label="Médico" value={datos?.medico ?? ""} onChange={(e) => cambiar({ medico: e.target.value })} style={selector}>
            {datos?.miCurp && <option value={datos.miCurp}>Mis pacientes</option>}
            <option value="todos">Todos los médicos</option>
            <option value="sin">Sin médico (sin consultas)</option>
            {datos?.medicos.filter((m) => m.curp !== datos.miCurp).map((m) => (
              <option key={m.curp} value={m.curp}>{m.nombre} ({m.pacientes})</option>
            ))}
          </select>
          <select aria-label="Última consulta" value={filtros.meses} disabled={datos?.medico === "sin"} onChange={(e) => cambiar({ meses: e.target.value })} style={selector}>
            {PERIODOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>

        {datos && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Filtro activo={!filtros.pendiente} total={datos.conPendiente} onClick={() => cambiar({ pendiente: "" })}>Cualquier pendiente</Filtro>
            {datos.tipos.map((t) => (
              <Filtro key={t.clave} activo={filtros.pendiente === t.clave} total={t.total} onClick={() => cambiar({ pendiente: t.clave })}>{t.nombre}</Filtro>
            ))}
          </div>
        )}
      </div>

      {error && <div className="card" role="alert" style={{ color: "#b91c1c" }}>{error}</div>}

      <div className="card" style={{ opacity: cargando ? 0.6 : 1 }}>
        {!datos ? (
          <div className="loading">Cargando pendientes…</div>
        ) : datos.filas.length === 0 ? (
          <p style={{ margin: 0, textAlign: "center", color: "#94a3b8", padding: "28px 0" }}>No hay pacientes con pendientes en esta selección.</p>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="tabla">
                <thead><tr><th>Paciente</th><th>Última consulta</th><th>Pendiente</th><th></th></tr></thead>
                <tbody>
                  {datos.filas.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <button type="button" onClick={() => navigate(`/renaced/pacientes/${p.id}`)} style={enlace}>
                          {[p.nombre, p.ap_pat, p.ap_mat].filter(Boolean).join(" ")}
                        </button>
                        <div style={{ fontSize: 12, color: "#94a3b8" }}>
                          {[p.expediente && `Exp. ${p.expediente}`, p.edad != null && `${p.edad} años`, p.tipo_nombre].filter(Boolean).join(" · ")}
                        </div>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>{fecha(p.ultima_consulta)}</td>
                      <td>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {datos.tipos.filter((t) => p.pendientes.includes(t.clave)).map((t) => (
                            <span key={t.clave} style={etiqueta}>{t.corto}</span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <button type="button" className="btn btn-primary btn-sm accion-escritura" onClick={() => navigate(`/renaced/consultas/${p.id}`)}>Abrir consulta</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginTop: 12, flexWrap: "wrap", fontSize: 13, color: "#64748b" }}>
              <span>{datos.total.toLocaleString("es-MX")} pacientes · página {filtros.pagina} de {paginas}</span>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" className="btn btn-secondary btn-sm" disabled={cargando || filtros.pagina <= 1} onClick={() => setFiltros((f) => ({ ...f, pagina: f.pagina - 1 }))}>Anterior</button>
                <button type="button" className="btn btn-secondary btn-sm" disabled={cargando || filtros.pagina >= paginas} onClick={() => setFiltros((f) => ({ ...f, pagina: f.pagina + 1 }))}>Siguiente</button>
              </div>
            </div>
          </>
        )}
      </div>
    </RenacedLayout>
  );
}

function Filtro({ activo, total, onClick, children }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={activo}
      style={{ padding: "7px 14px", borderRadius: 20, fontSize: 13, fontWeight: 600, cursor: "pointer",
        border: `1px solid ${activo ? "#1d4ed8" : "#e2e8f0"}`, background: activo ? "#1d4ed8" : "#fff", color: activo ? "#fff" : "#334155" }}>
      {children} <strong>{total.toLocaleString("es-MX")}</strong>
    </button>
  );
}

const selector = { padding: "8px 10px", border: "1px solid #d1d5db", borderRadius: 7, fontSize: 14, minWidth: 220 };
const enlace = { background: "none", border: "none", padding: 0, cursor: "pointer", fontWeight: 700, color: "#1d4ed8", textAlign: "left", fontSize: 14 };
const etiqueta = { padding: "2px 9px", borderRadius: 20, fontSize: 12, fontWeight: 600, background: "#fef3c7", color: "#92400e", whiteSpace: "nowrap" };
