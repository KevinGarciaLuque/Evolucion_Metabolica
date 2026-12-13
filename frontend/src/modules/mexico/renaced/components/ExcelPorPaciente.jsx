import { useEffect, useState } from "react";
import { getPacientes, descargarExcelPaciente } from "../api/renacedApi";
import { descargarBlob } from "../utils/descargas";
import { hoyISO } from "../../../../shared/utils/zonaHoraria";
import { HiOutlineUser, HiOutlineArrowDownTray } from "react-icons/hi2";

const nombreDe = (p) =>
  p.identidad_oculta
    ? `Paciente ${p.id}`
    : [p.nombre, p.ap_pat, p.ap_mat].filter(Boolean).join(" ");

export default function ExcelPorPaciente() {
  const [busqueda, setBusqueda] = useState("");
  const [resultados, setResultados] = useState(null);
  const [paciente, setPaciente] = useState(null);
  const [descargando, setDescargando] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const texto = busqueda.trim();
    if (!texto || paciente) { setResultados(null); return; }
    let vigente = true;
    const t = setTimeout(() => {
      getPacientes({ busqueda: texto, limit: 10 })
        .then((r) => { if (vigente) { setResultados(r.data.data); setError(null); } })
        .catch(() => { if (vigente) setError("No se pudo buscar. Intenta de nuevo."); });
    }, 350);
    return () => { vigente = false; clearTimeout(t); };
  }, [busqueda, paciente]);

  async function descargar() {
    setDescargando(true);
    setError(null);
    try {
      const { data } = await descargarExcelPaciente(paciente.id);
      descargarBlob(data, `RENACED_Paciente_${paciente.id}_${hoyISO()}.xlsx`);
    } catch {
      setError("No se pudo generar el Excel del paciente. Intenta de nuevo.");
    } finally {
      setDescargando(false);
    }
  }

  return (
    <section className="rep-card">
      <header className="rep-card-head">
        <span className="rep-icono"><HiOutlineUser size={22} /></span>
        <div>
          <h2>Expediente de un paciente</h2>
          <p>Todos sus datos e historial en una sola hoja de Excel.</p>
        </div>
      </header>

      {error && <p className="rep-error">{error}</p>}

      <div className="rep-fila">
        <input
          type="search"
          value={paciente ? nombreDe(paciente) : busqueda}
          onChange={(e) => { setPaciente(null); setBusqueda(e.target.value); }}
          placeholder="Buscar por nombre, CURP, expediente o folio…"
          aria-label="Buscar paciente"
        />
        <button
          className="btn btn-primary"
          onClick={descargar}
          disabled={!paciente || descargando}
        >
          <HiOutlineArrowDownTray size={16} />
          {descargando ? "Generando…" : "Descargar Excel"}
        </button>
      </div>

      {resultados && (
        <div style={{ marginTop: 8, border: "1px solid #e2e8f0", borderRadius: 8, overflow: "hidden" }}>
          {resultados.length === 0 && (
            <div style={{ padding: "10px 14px", fontSize: 13, color: "#64748b" }}>Sin resultados</div>
          )}
          {resultados.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPaciente(p)}
              style={{
                display: "block", width: "100%", textAlign: "left", padding: "10px 14px",
                background: "#fff", border: "none", borderBottom: "1px solid #f1f5f9", cursor: "pointer",
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 600, color: "#0f172a" }}>{nombreDe(p)}</div>
              <div style={{ fontSize: 12, color: "#64748b" }}>
                {[p.curp, p.expediente && `Exp. ${p.expediente}`, p.folio_renaced && `Folio ${p.folio_renaced}`, p.unidad]
                  .filter(Boolean).join(" · ")}
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
