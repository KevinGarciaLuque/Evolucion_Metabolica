// Lista de trabajo por médico: pacientes activos a los que les falta algún seguimiento.
// El médico de un paciente es quien atendió su última consulta.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiDownload, FiChevronLeft, FiChevronRight, FiCheckCircle } from "react-icons/fi";
import RenacedLayout from "../components/RenacedLayout";
import { getPendientes, descargarPendientes } from "../api/renacedApi";
import { descargarBlob } from "../utils/descargas";
import "./RenacedPendientes.css";

const PERIODOS = [["12", "Vistos en el último año"], ["24", "Vistos en los últimos 2 años"], ["0", "Todos, sin importar cuándo"]];
const COLORES = {
  sin_consulta: "#7c3aed", sin_hba1c: "#dc2626", sin_ojos: "#0284c7",
  sin_rinon: "#d97706", sin_pies: "#059669", sin_lipidos: "#db2777",
};
const num = (n) => Number(n || 0).toLocaleString("es-MX");
const iniciales = (p) => `${p.nombre?.[0] || ""}${p.ap_pat?.[0] || ""}`.toUpperCase();

function ultimaConsulta(v) {
  if (!v) return { fecha: "Sin consultas", hace: "" };
  const [a, m, d] = v.split("-").map(Number);
  const dias = Math.max(0, Math.round((new Date().setHours(0, 0, 0, 0) - new Date(a, m - 1, d)) / 86400000));
  const hace = dias === 0 ? "hoy" : dias === 1 ? "ayer" : dias < 60 ? `hace ${dias} días`
    : dias < 730 ? `hace ${Math.floor(dias / 30.4)} meses` : `hace ${Math.floor(dias / 365)} años`;
  return { fecha: `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${a}`, hace };
}

export default function RenacedPendientes() {
  const navigate = useNavigate();
  const [filtros, setFiltros] = useState({ medico: "", meses: "24", pendiente: "", pagina: 1 });
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [descargando, setDescargando] = useState(false);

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

  async function descargar() {
    setDescargando(true);
    setError("");
    try {
      const { pagina, ...params } = filtros;
      const { data } = await descargarPendientes(params);
      descargarBlob(data, "RENACED_Pendientes.xlsx");
    } catch {
      setError("No se pudo generar el Excel. Intenta de nuevo.");
    } finally {
      setDescargando(false);
    }
  }

  const tarjetas = datos
    ? [{ clave: "", nombre: "Cualquier pendiente", total: datos.conPendiente, color: "#1d4ed8" },
      ...datos.tipos.map((t) => ({ ...t, color: COLORES[t.clave] }))]
    : [];

  return (
    <RenacedLayout>
      <header className="pend-encabezado">
        <div>
          <h1>Pendientes de seguimiento</h1>
          <p>Pacientes activos con algo por revisar, según el médico que atendió su última consulta.</p>
        </div>
        <button type="button" className="pend-excel" onClick={descargar} disabled={descargando || !datos?.total}>
          <FiDownload size={16} /> {descargando ? "Generando…" : "Descargar Excel"}
        </button>
      </header>

      <div className="pend-filtros">
        <label>
          <span>Médico</span>
          <select value={datos?.medico ?? ""} onChange={(e) => cambiar({ medico: e.target.value })}>
            {datos?.miCurp && <option value={datos.miCurp}>Mis pacientes</option>}
            <option value="todos">Todos los médicos</option>
            <option value="sin">Sin médico (sin consultas)</option>
            {datos?.medicos.filter((m) => m.curp !== datos.miCurp).map((m) => (
              <option key={m.curp} value={m.curp}>{m.nombre} ({m.pacientes})</option>
            ))}
          </select>
        </label>
        <label>
          <span>Última consulta</span>
          <select value={filtros.meses} disabled={datos?.medico === "sin"} onChange={(e) => cambiar({ meses: e.target.value })}>
            {PERIODOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>

      <div className="pend-tarjetas">
        {tarjetas.map((t) => {
          const parte = datos.conPendiente ? Math.round((t.total / datos.conPendiente) * 100) : 0;
          const activa = filtros.pendiente === t.clave;
          return (
            <button key={t.clave} type="button" aria-pressed={activa} className={`pend-tarjeta${activa ? " activa" : ""}`}
              style={{ "--color": t.color }} onClick={() => cambiar({ pendiente: t.clave })}>
              <strong>{num(t.total)}</strong>
              <span>{t.nombre}</span>
              {t.clave && <i aria-hidden="true"><b style={{ width: `${parte}%` }} /></i>}
              {t.clave && <small>{parte}% de la lista</small>}
            </button>
          );
        })}
      </div>

      {error && <div className="card" role="alert" style={{ color: "#b91c1c" }}>{error}</div>}

      <div className="pend-lista" style={{ opacity: cargando ? 0.6 : 1 }}>
        {!datos ? (
          <div className="loading">Cargando pendientes…</div>
        ) : datos.filas.length === 0 ? (
          <div className="pend-vacio">
            <FiCheckCircle size={30} />
            <p>No hay pacientes con pendientes en esta selección.</p>
          </div>
        ) : (
          <>
            <div style={{ overflowX: "auto" }}>
              <table className="pend-tabla">
                <thead><tr><th>Paciente</th><th>Última consulta</th><th>Le falta</th><th /></tr></thead>
                <tbody>
                  {datos.filas.map((p) => {
                    const u = ultimaConsulta(p.ultima_consulta);
                    return (
                      <tr key={p.id}>
                        <td>
                          <div className="pend-paciente">
                            <span className="pend-avatar" aria-hidden="true">{iniciales(p)}</span>
                            <div>
                              <button type="button" className="pend-nombre" onClick={() => navigate(`/renaced/pacientes/${p.id}`)}>
                                {[p.nombre, p.ap_pat, p.ap_mat].filter(Boolean).join(" ")}
                              </button>
                              <small>{[p.expediente && `Exp. ${p.expediente}`, p.edad != null && `${p.edad} años`, p.tipo_nombre].filter(Boolean).join(" · ")}</small>
                            </div>
                          </div>
                        </td>
                        <td className="pend-fecha">{u.fecha}<small>{u.hace}</small></td>
                        <td>
                          <div className="pend-etiquetas">
                            {datos.tipos.filter((t) => p.pendientes.includes(t.clave)).map((t) => (
                              <span key={t.clave} style={{ "--color": COLORES[t.clave] }}>{t.corto}</span>
                            ))}
                          </div>
                        </td>
                        <td className="pend-accion">
                          <button type="button" className="pend-abrir accion-escritura" onClick={() => navigate(`/renaced/consultas/${p.id}`)}>
                            Abrir consulta <FiChevronRight size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <footer className="pend-paginas">
              <span>{num((filtros.pagina - 1) * datos.limite + 1)}–{num(Math.min(filtros.pagina * datos.limite, datos.total))} de {num(datos.total)} pacientes</span>
              <div>
                <button type="button" aria-label="Página anterior" disabled={cargando || filtros.pagina <= 1} onClick={() => setFiltros((f) => ({ ...f, pagina: f.pagina - 1 }))}><FiChevronLeft /></button>
                <span>Página {filtros.pagina} de {paginas}</span>
                <button type="button" aria-label="Página siguiente" disabled={cargando || filtros.pagina >= paginas} onClick={() => setFiltros((f) => ({ ...f, pagina: f.pagina + 1 }))}><FiChevronRight /></button>
              </div>
            </footer>
          </>
        )}
      </div>
    </RenacedLayout>
  );
}
