import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import RenacedLayout from "../components/RenacedLayout";
import ListaIndicador from "../components/ListaIndicador";
import { getIndicadores, getUnidadesPaciente } from "../api/renacedApi";
import "./RenacedIndicadores.css";

const PERIODOS = [[3, "3 meses"], [6, "6 meses"], [12, "12 meses"], [24, "2 años"], [0, "Todo"]];
const TIPOS = [["tipo1", "Tipo 1"], ["tipo2", "Tipo 2"], ["lada", "LADA"], ["mody", "MODY"], ["pancreas", "Pancreatectomía"],
  ["fibrosis", "Fibrosis quística"], ["neonatal", "Neonatal"], ["gestacional", "Gestacional"], ["otro", "Otro"], ["sin_dx", "Sin diagnóstico"]];

const METAS = [
  ["hba1c_meta", "Menor a 7%", "verde"],
  ["hba1c_medio", "De 7% a 9%", "ambar"],
  ["hba1c_alto", "Mayor a 9%", "rojo"],
  ["hba1c_sin", "Sin dato", "gris"],
];

const SECCIONES = [
  {
    titulo: "Tiempo en rango del sensor", nota: "Meta: 70% o más. Último dato del periodo (monitoreo o reporte importado).",
    items: [["tir_meta", "70% o más", "verde"], ["tir_medio", "De 50% a 69%", "ambar"], ["tir_bajo", "Menor a 50%", "rojo"], ["tir_sin", "Sin dato", "gris"]],
  },
  {
    titulo: "Tratamiento y tecnología", nota: "Situación actual: tratamiento activo y último registro de monitoreo.",
    items: [["disp_micro", "Microinfusora"], ["disp_pluma", "Pluma"], ["disp_jeringa", "Jeringa"], ["disp_sin", "Sin dispositivo registrado"],
      ["sensor", "Usa sensor de glucosa"], ["no_insulinico", "Medicamento no insulínico"]],
  },
  {
    titulo: "Complicaciones crónicas", nota: "Pacientes que la tienen registrada alguna vez. No depende del periodo.",
    items: [["retinopatia", "Retinopatía"], ["nefropatia", "Nefropatía"], ["neuropatia", "Neuropatía"], ["pie", "Pie diabético"], ["cardiovascular", "Cardiovascular o vascular"]],
  },
  {
    titulo: "Eventos agudos", nota: "Pacientes con al menos un evento registrado en el periodo.",
    items: [["cetoacidosis", "Cetoacidosis"], ["hipo_severa", "Hipoglucemia severa"], ["hospitalizacion", "Hospitalización"]],
  },
  {
    titulo: "Seguimiento pendiente", nota: "Solo pacientes activos. Plazos fijos: no cambian con el periodo.", base: "activos",
    items: [["sin_consulta", "Sin consulta en 6 meses"], ["sin_hba1c", "Sin HbA1c en 12 meses"], ["sin_ojos", "Sin revisión de ojos en 12 meses"],
      ["sin_rinon", "Sin estudio de riñón en 12 meses"], ["sin_pies", "Sin revisión de pies en 12 meses"], ["sin_lipidos", "Sin lípidos en 12 meses"]],
  },
];

const cifra = (n) => Number(n || 0).toLocaleString("es-MX");
const pct = (n, total) => (total ? `${Math.round((n / total) * 100)}%` : "—");

export default function RenacedIndicadores() {
  const [filtros, setFiltros] = useState({ periodo: 12, tipo: "", unidad_id: "", sexo: "", edad: "", estatus: "" });
  const [consulta, setConsulta] = useState(null); // { clave, datos | error }
  const [lista, setLista] = useState(null); // { indicador, titulo, tipo }
  const [{ unidades }, setAlcance] = useState({ unidades: [] });

  const clave = JSON.stringify(filtros);
  const datos = consulta?.datos; // se conserva lo anterior mientras llega lo nuevo
  const cargando = consulta?.clave !== clave;

  useEffect(() => {
    getUnidadesPaciente().then((r) => setAlcance(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    let vigente = true;
    getIndicadores(JSON.parse(clave))
      .then((r) => { if (vigente) setConsulta({ clave, datos: r.data }); })
      .catch((e) => { if (vigente) setConsulta({ clave, error: e.response?.data?.error || "No se pudieron calcular los indicadores" }); });
    return () => { vigente = false; };
  }, [clave]);

  const cambiar = (campo) => (e) => setFiltros((f) => ({ ...f, [campo]: e.target.value }));
  const abrir = (indicador, titulo, tipo = filtros.tipo) => setLista({ indicador, titulo, tipo });
  const v = datos?.valores;
  const nombreTipo = TIPOS.find(([k]) => k === filtros.tipo)?.[1];

  return (
    <RenacedLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Indicadores</h1>
          <p className="page-subtitle">Toca cualquier número para ver los pacientes y descargarlos en Excel.</p>
        </div>
      </div>

      <div className="ind-pagina">
        <div className="ind-card ind-filtros">
          <div className="ind-periodos" role="group" aria-label="Periodo">
            {PERIODOS.map(([meses, nombre]) => (
              <button key={meses} type="button" className={`ind-chip${Number(filtros.periodo) === meses ? " activo" : ""}`}
                onClick={() => setFiltros((f) => ({ ...f, periodo: meses }))}>{nombre}</button>
            ))}
          </div>
          <select value={filtros.tipo} onChange={cambiar("tipo")} aria-label="Tipo de diabetes">
            <option value="">Todos los tipos</option>
            {TIPOS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
          {unidades.length > 1 && (
            <select value={filtros.unidad_id} onChange={cambiar("unidad_id")} aria-label="Clínica">
              <option value="">Todas las clínicas</option>
              {unidades.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}
            </select>
          )}
          <select value={filtros.edad} onChange={cambiar("edad")} aria-label="Edad">
            <option value="">Todas las edades</option>
            <option value="0-12">0 a 12 años</option>
            <option value="13-17">13 a 17 años</option>
            <option value="18-25">18 a 25 años</option>
            <option value="26+">26 años o más</option>
          </select>
          <select value={filtros.sexo} onChange={cambiar("sexo")} aria-label="Sexo">
            <option value="">Ambos sexos</option>
            <option value="F">Mujeres</option>
            <option value="M">Hombres</option>
          </select>
          <select value={filtros.estatus} onChange={cambiar("estatus")} aria-label="Estatus">
            <option value="">Activos e inactivos</option>
            <option value="activos">Solo activos</option>
          </select>
        </div>

        {consulta?.error && !cargando && <p className="ind-error">{consulta.error}</p>}
        {!datos && !consulta?.error && <p className="ind-nota">Calculando…</p>}

        {datos && (
          <div className={`ind-contenido${cargando ? " cargando" : ""}`}>
            <section className="ind-card">
              <h2>Pacientes por tipo de diabetes</h2>
              <p className="ind-nota">Según el último diagnóstico registrado.</p>
              <div className="ind-grid">
                {datos.tipos.map((t) => (
                  <button key={t.tipo} type="button" className="ind-dato" onClick={() => abrir(`tipo_${t.tipo}`, t.nombre, "")}>
                    <strong>{cifra(t.total)}</strong>
                    <span>{t.nombre}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="ind-card">
              <h2>Control glucémico (HbA1c)</h2>
              <p className="ind-nota">
                Último resultado de cada paciente {Number(filtros.periodo) ? `en los últimos ${filtros.periodo} meses` : "en todo su historial"}
                {nombreTipo ? ` · ${nombreTipo}` : ""}. El porcentaje de las tres primeras es sobre quienes tienen resultado.
              </p>
              <div className="ind-grid">
                {METAS.map(([k, nombre, color]) => (
                  <button key={k} type="button" className={`ind-dato ${color}`} onClick={() => abrir(k, `HbA1c: ${nombre}`)}>
                    <strong>{cifra(v[k])}</strong>
                    <span>{nombre}</span>
                    <em>{pct(v[k], k === "hba1c_sin" ? v.total : v.total - v.hba1c_sin)}</em>
                  </button>
                ))}
              </div>
              <div className="table-responsive">
                <table className="ind-tabla">
                  <thead>
                    <tr><th>Tipo</th><th>Pacientes</th>{METAS.map(([k, n]) => <th key={k}>{n}</th>)}</tr>
                  </thead>
                  <tbody>
                    {datos.tipos.map((t) => (
                      <tr key={t.tipo}>
                        <th>{t.nombre}</th>
                        <td>{cifra(t.total)}</td>
                        {METAS.map(([k, n]) => (
                          <td key={k}>
                            <button type="button" onClick={() => abrir(k, `${t.nombre} · HbA1c: ${n}`, t.tipo)}>{cifra(t[k])}</button>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {SECCIONES.map((s) => {
              const total = s.base === "activos" ? v.activos : v.total;
              return (
                <section key={s.titulo} className="ind-card">
                  <h2>{s.titulo}</h2>
                  <p className="ind-nota">{s.nota}</p>
                  <div className="ind-grid">
                    {s.items.map(([k, nombre, color]) => (
                      <button key={k} type="button" className={`ind-dato ${color || ""}`} onClick={() => abrir(k, nombre)}>
                        <strong>{cifra(v[k])}</strong>
                        <span>{nombre}</span>
                        <em>{pct(v[k], total)}</em>
                      </button>
                    ))}
                  </div>
                </section>
              );
            })}

            <p className="ind-nota">
              Las cifras cuentan lo que está capturado en el registro: un dato que falta no significa que el paciente no lo tenga.
              Ver también <Link to="/renaced/reportes">Reportes</Link>.
            </p>
          </div>
        )}
      </div>

      {lista && (
        <ListaIndicador
          key={`${lista.indicador}-${lista.tipo}`}
          titulo={lista.titulo}
          params={{ ...filtros, tipo: lista.tipo, indicador: lista.indicador }}
          onCerrar={() => setLista(null)}
        />
      )}
    </RenacedLayout>
  );
}
