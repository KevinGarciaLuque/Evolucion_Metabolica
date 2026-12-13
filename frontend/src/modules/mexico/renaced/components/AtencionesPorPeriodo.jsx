import { useEffect, useState } from "react";
import { getResumenAtenciones, descargarAtenciones } from "../api/renacedApi";
import { descargarBlob } from "../utils/descargas";
import { hoyISO } from "../../../../shared/utils/zonaHoraria";
import { HiOutlineCalendarDays, HiOutlineArrowDownTray } from "react-icons/hi2";

const iso = (a, m, d) => new Date(Date.UTC(a, m, d)).toISOString().slice(0, 10);

// Periodos rápidos calculados a partir de "hoy" del país (AAAA-MM-DD)
function periodos(hoy) {
  const [a, m] = hoy.split("-").map(Number);
  return [
    { id: "mes", nombre: "Este mes", desde: iso(a, m - 1, 1), hasta: hoy },
    { id: "mes_ant", nombre: "Mes anterior", desde: iso(a, m - 2, 1), hasta: iso(a, m - 1, 0) },
    { id: "tres", nombre: "Últimos 3 meses", desde: iso(a, m - 3, 1), hasta: hoy },
    { id: "anio", nombre: "Este año", desde: `${a}-01-01`, hasta: hoy },
  ];
}

export default function AtencionesPorPeriodo({ clinicas, esAdmin }) {
  const rapidos = periodos(hoyISO());
  const [desde, setDesde] = useState(rapidos[1].desde);
  const [hasta, setHasta] = useState(rapidos[1].hasta);
  const [clinicaId, setClinicaId] = useState("");
  const [consulta, setConsulta] = useState(null); // { clave, resumen | error }
  const [descargando, setDescargando] = useState(false);
  const [errorDescarga, setErrorDescarga] = useState(null);

  const rangoValido = Boolean(desde && hasta && desde <= hasta);
  const clave = `${desde}|${hasta}|${clinicaId}`;
  const actual = consulta?.clave === clave ? consulta : null;
  const resumen = actual?.resumen;
  const error = errorDescarga || actual?.error || (desde && hasta && !rangoValido ? "La fecha inicial es posterior a la final" : null);

  useEffect(() => {
    if (!rangoValido) return;
    let vigente = true;
    const t = setTimeout(() => {
      getResumenAtenciones({ desde, hasta, ...(clinicaId && { unidad_id: clinicaId }) })
        .then((r) => { if (vigente) setConsulta({ clave, resumen: r.data }); })
        .catch((e) => { if (vigente) setConsulta({ clave, error: e.response?.data?.error || "No se pudo consultar el periodo" }); });
    }, 300);
    return () => { vigente = false; clearTimeout(t); };
  }, [desde, hasta, clinicaId, clave, rangoValido]);

  async function descargar() {
    setDescargando(true);
    setErrorDescarga(null);
    try {
      const { data } = await descargarAtenciones({ desde, hasta, ...(clinicaId && { unidad_id: clinicaId }) });
      descargarBlob(data, `RENACED_Atenciones_${desde}_a_${hasta}.xlsx`);
    } catch {
      setErrorDescarga("No se pudo generar el reporte. Intenta de nuevo.");
    } finally {
      setDescargando(false);
    }
  }

  const cifra = (v) => (resumen ? v.toLocaleString("es-MX") : "—");

  return (
    <section className="rep-card">
      <header className="rep-card-head">
        <span className="rep-icono"><HiOutlineCalendarDays size={22} /></span>
        <div>
          <h2>Atenciones por periodo</h2>
          <p>Excel en una sola hoja, con una fila por cada atención. Un paciente con dos consultas aparece dos veces.</p>
        </div>
      </header>

      <div className="rep-chips">
        {rapidos.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`rep-chip${desde === p.desde && hasta === p.hasta ? " activo" : ""}`}
            onClick={() => { setDesde(p.desde); setHasta(p.hasta); }}
          >
            {p.nombre}
          </button>
        ))}
      </div>

      <div className="rep-filtros">
        {esAdmin && (
          <label className="rep-campo rep-campo-ancho">
            Clínica
            <select value={clinicaId} onChange={(e) => setClinicaId(e.target.value)}>
              <option value="">Todas las clínicas</option>
              {clinicas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </label>
        )}
        <label className="rep-campo">
          Desde
          <input type="date" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} />
        </label>
        <label className="rep-campo">
          Hasta
          <input type="date" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} />
        </label>
      </div>

      {error && <p className="rep-error">{error}</p>}

      <div className="rep-resumen">
        <div><strong>{cifra(resumen?.atenciones)}</strong><span>Atenciones</span></div>
        <div><strong>{cifra(resumen?.consultas)}</strong><span>Consultas</span></div>
        <div><strong>{cifra(resumen?.pacientes)}</strong><span>Pacientes</span></div>
        <button className="btn btn-primary" onClick={descargar} disabled={!resumen?.atenciones || descargando}>
          <HiOutlineArrowDownTray size={16} />
          {descargando ? "Generando…" : "Descargar Excel"}
        </button>
      </div>
      {resumen?.atenciones === 0 && <p className="rep-nota">No hay atenciones registradas en este periodo.</p>}
    </section>
  );
}
