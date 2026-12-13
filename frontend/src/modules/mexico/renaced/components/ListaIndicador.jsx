import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HiOutlineArrowDownTray, HiXMark } from "react-icons/hi2";
import { getPacientesIndicador, descargarIndicador } from "../api/renacedApi";
import { descargarBlob } from "../utils/descargas";

const POR_PAGINA = 50;

// Lista de los pacientes detrás de una cifra de Indicadores, con descarga a Excel
export default function ListaIndicador({ titulo, params, onCerrar }) {
  const [pagina, setPagina] = useState(1);
  const [respuesta, setRespuesta] = useState(null); // { pagina, total, filas | error }
  const [descargando, setDescargando] = useState(false);
  const [errorDescarga, setErrorDescarga] = useState(null);
  const clave = JSON.stringify(params);

  useEffect(() => {
    let vigente = true;
    getPacientesIndicador({ ...JSON.parse(clave), pagina })
      .then((r) => { if (vigente) setRespuesta({ pagina, ...r.data }); })
      .catch((e) => { if (vigente) setRespuesta({ pagina, total: 0, filas: [], error: e.response?.data?.error || "No se pudo cargar la lista" }); });
    return () => { vigente = false; };
  }, [clave, pagina]);

  useEffect(() => {
    const cerrar = (e) => { if (e.key === "Escape") onCerrar(); };
    document.addEventListener("keydown", cerrar);
    return () => document.removeEventListener("keydown", cerrar);
  }, [onCerrar]);

  const cargando = respuesta?.pagina !== pagina;
  const paginas = respuesta ? Math.max(1, Math.ceil(respuesta.total / POR_PAGINA)) : 1;

  async function descargar() {
    setDescargando(true);
    setErrorDescarga(null);
    try {
      const { data } = await descargarIndicador(params);
      descargarBlob(data, `RENACED_Indicador_${params.indicador}.xlsx`);
    } catch {
      setErrorDescarga("No se pudo generar el Excel. Intenta de nuevo.");
    } finally {
      setDescargando(false);
    }
  }

  return (
    <div className="ind-fondo" onClick={onCerrar}>
      <div className="ind-modal" role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => e.stopPropagation()}>
        <header>
          <div>
            <h2>{titulo}</h2>
            <p className="ind-nota">{respuesta ? `${respuesta.total.toLocaleString("es-MX")} pacientes` : "Cargando…"}</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={descargar} disabled={descargando || !respuesta?.total}>
            <HiOutlineArrowDownTray /> {descargando ? "Generando…" : "Excel"}
          </button>
          <button type="button" className="ind-cerrar" onClick={onCerrar} aria-label="Cerrar"><HiXMark /></button>
        </header>

        {(errorDescarga || respuesta?.error) && <p className="ind-error">{errorDescarga || respuesta.error}</p>}

        <div className={`ind-modal-cuerpo${cargando ? " cargando" : ""}`}>
          {respuesta && (
            <table className="ind-tabla">
              <thead>
                <tr><th>Paciente</th><th>Edad</th><th>Tipo</th><th>HbA1c</th><th>Rango</th><th>Clínica</th></tr>
              </thead>
              <tbody>
                {respuesta.filas.map((p) => (
                  <tr key={p.id}>
                    <th><Link to={`/renaced/pacientes/${p.id}`}>{[p.nombre, p.ap_pat, p.ap_mat].filter(Boolean).join(" ")}</Link></th>
                    <td>{p.edad ?? "—"}</td>
                    <td>{p.tipo_nombre}</td>
                    <td>{p.hba1c == null ? "—" : `${Number(p.hba1c)}%`}</td>
                    <td>{p.tir == null ? "—" : `${Number(p.tir)}%`}</td>
                    <td>{p.clinica || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {respuesta && !respuesta.filas.length && !respuesta.error && <p className="ind-nota">No hay pacientes en este grupo.</p>}
        </div>

        {paginas > 1 && (
          <footer>
            <button type="button" className="btn" disabled={pagina <= 1} onClick={() => setPagina((p) => p - 1)}>Anterior</button>
            <span className="ind-nota">Página {pagina} de {paginas}</span>
            <button type="button" className="btn" disabled={pagina >= paginas} onClick={() => setPagina((p) => p + 1)}>Siguiente</button>
          </footer>
        )}
      </div>
    </div>
  );
}
