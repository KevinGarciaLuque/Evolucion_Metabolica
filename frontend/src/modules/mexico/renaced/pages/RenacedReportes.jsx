import { useEffect, useState } from "react";
import { hoyISO } from "../../../../shared/utils/zonaHoraria";
import RenacedLayout from "../components/RenacedLayout";
import AtencionesPorPeriodo from "../components/AtencionesPorPeriodo";
import ExcelPorPaciente from "../components/ExcelPorPaciente";
import { descargarExcel, descargarCSV, descargarPDF, descargarReporteClinica, descargarListadoClinica, getUnidadesPaciente } from "../api/renacedApi";
import { useRenacedAuth } from "../context/RenacedAuthContext";
import { descargarBlob } from "../utils/descargas";
import { HiOutlineArrowDownTray, HiOutlineBuildingOffice2, HiOutlineFolderArrowDown } from "react-icons/hi2";
import "./RenacedReportes.css";

const GENERALES = [
  {
    id: "excel", formato: "XLSX", titulo: "Base completa en Excel",
    descripcion: "Todos los pacientes, con su última consulta y sus últimos resultados de laboratorio.",
    ext: "xlsx", fn: descargarExcel,
  },
  {
    id: "csv", formato: "CSV", titulo: "Lista de pacientes",
    descripcion: "Datos demográficos, diagnóstico y estatus, para importar en otros sistemas.",
    ext: "csv", fn: descargarCSV,
  },
  {
    id: "pdf", formato: "PDF", titulo: "Reporte estadístico ALAD",
    descripcion: "Totales por sexo, tipo de diabetes, control glucémico y complicaciones crónicas.",
    ext: "pdf", fn: descargarPDF,
  },
];

export default function RenacedReportes() {
  const { usuario } = useRenacedAuth();

  const [descargando, setDescargando] = useState(null);
  const [error, setError] = useState(null);
  // El servidor dice si el usuario puede elegir entre todas las clínicas
  const [{ admin: esAdmin, unidades: clinicas }, setAlcance] = useState({ admin: false, unidades: [] });
  const [clinicaId, setClinicaId] = useState("");

  useEffect(() => {
    getUnidadesPaciente()
      .then((r) => setAlcance(r.data))
      .catch(() => {});
  }, []);

  async function descargar(id, pedir, nombre, mensaje) {
    setDescargando(id);
    setError(null);
    try {
      const resp = await pedir();
      descargarBlob(resp.data, nombre);
    } catch (e) {
      setError(e.response?.data?.error || mensaje);
    } finally {
      setDescargando(null);
    }
  }

  function descargarPorClinica() {
    const id = esAdmin ? clinicaId : usuario?.unidad_servicio_id;
    const nombre = clinicas.find((c) => String(c.id) === String(id))?.nombre || "mi_clinica";
    descargar("clinica", () => descargarReporteClinica(id),
      `RENACED_${nombre.replace(/[^a-zA-Z0-9]+/g, "_")}_${hoyISO()}.pdf`,
      "No se pudo generar el reporte de la clínica");
  }

  // Listado en Excel: todas las consultas de los pacientes de la clínica
  function descargarListado() {
    const id = esAdmin ? clinicaId : usuario?.unidad_servicio_id;
    const nombre = clinicas.find((c) => String(c.id) === String(id))?.nombre || "Mi clinica";
    descargar("listado", () => descargarListadoClinica(id),
      `${nombre.replace(/[\\/:*?"<>|]+/g, " ").trim()}_${hoyISO()}.xlsx`,
      "No se pudo generar el Excel de la clínica");
  }

  return (
    <RenacedLayout>
      <div className="page-header">
        <div>
          <h1>Reportes y Exportación</h1>
          <p className="page-subtitle">Consulta y descarga la información del registro</p>
        </div>
      </div>

      <div className="rep-pagina">
        {error && <p className="rep-error" role="alert">{error}</p>}

        <AtencionesPorPeriodo clinicas={clinicas} esAdmin={esAdmin} />

        <div className="rep-dos">
          <ExcelPorPaciente />

          <section className="rep-card">
            <header className="rep-card-head">
              <span className="rep-icono"><HiOutlineBuildingOffice2 size={22} /></span>
              <div>
                <h2>Reportes por clínica</h2>
                <p>PDF de indicadores o Excel con todas las consultas y el historial de {esAdmin ? "la clínica que elijas" : "tu clínica"}.</p>
              </div>
            </header>
            <div className="rep-fila">
              {esAdmin && (
                <select value={clinicaId} onChange={(e) => setClinicaId(e.target.value)} aria-label="Clínica">
                  <option value="">Selecciona una clínica…</option>
                  {clinicas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
              )}
              <button
                className="btn btn-primary"
                onClick={descargarPorClinica}
                disabled={descargando !== null || !(esAdmin ? clinicaId : usuario?.unidad_servicio_id)}
              >
                <HiOutlineArrowDownTray size={16} />
                {descargando === "clinica" ? "Generando…" : "Descargar PDF"}
              </button>
              <button
                className="btn btn-outline"
                onClick={descargarListado}
                disabled={descargando !== null || !(esAdmin ? clinicaId : usuario?.unidad_servicio_id)}
              >
                <HiOutlineArrowDownTray size={16} />
                {descargando === "listado" ? "Generando…" : "Descargar Excel"}
              </button>
            </div>
          </section>
        </div>

        <section className="rep-card">
          <header className="rep-card-head">
            <span className="rep-icono"><HiOutlineFolderArrowDown size={22} /></span>
            <div>
              <h2>Exportaciones generales</h2>
              <p>Información de todos los pacientes a los que tienes acceso, sin filtro de fechas.</p>
            </div>
          </header>
          <ul className="rep-lista">
            {GENERALES.map((r) => (
              <li key={r.id}>
                <span className="rep-formato">{r.formato}</span>
                <div className="rep-lista-texto">
                  <strong>{r.titulo}</strong>
                  <span>{r.descripcion}</span>
                </div>
                <button
                  className="btn btn-outline"
                  disabled={descargando !== null}
                  onClick={() => descargar(r.id, r.fn, `RENACED_Mexico_${hoyISO()}.${r.ext}`, `No se pudo generar: ${r.titulo}`)}
                >
                  <HiOutlineArrowDownTray size={16} />
                  {descargando === r.id ? "Generando…" : "Descargar"}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </RenacedLayout>
  );
}
