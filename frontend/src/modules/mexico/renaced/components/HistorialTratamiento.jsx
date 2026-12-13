import { useEffect, useState } from "react";
import { getTratamiento, finalizarTratamiento, createTratamientoOtx } from "../api/renacedApi";
import { hoyISO } from "../../../../shared/utils/zonaHoraria";
import { lineasParametros } from "../utils/parametrosInsulina";

const dia = (v) => (v ? String(v).slice(0, 10) : "");
const texto = (lista) => lista.filter(Boolean).join(" · ");

const NUEVO_OTRO = { descripcion: "", dosis: "", fecha_inicio: "", fecha_fin: "" };
const COMUNES = ["Estatinas", "Levotiroxina", "IECA", "ARA II", "Betabloqueadores", "Aspirina", "Fibratos"];
const titulo = { fontSize: 12, fontWeight: 800, color: "#334155", textTransform: "uppercase", letterSpacing: "0.05em", margin: "14px 0 8px" };

/** Une tratamientos de insulina, orales y otros en una sola lista, el más reciente primero. */
function unir({ tratamientos = [], insulinas = [], orales = [], otros = [] }) {
  const filas = [
    ...tratamientos.map((t) => ({
      tipo: "principal", clase: "Insulina / terapia", r: t,
      nombre: texto([
        t.terapia, t.esquema_insulina, t.dispositivo, t.monitor && `Sensor ${t.monitor}`,
        ...insulinas.filter((i) => i.tratamiento_id === t.id)
          .map((i) => `${i.insulina}${i.dosis_unidades != null ? ` ${Number(i.dosis_unidades)} U` : ""}`),
        t.total_diaria != null && `Total ${Number(t.total_diaria)} U/día`,
        ...lineasParametros(t.parametros_insulina),
      ]) || "Tratamiento sin detalle",
    })),
    ...orales.map((o) => ({
      tipo: "oral", clase: "Antidiabético oral", r: o,
      nombre: texto([o.antidiabetico, o.dosis_mg != null && `${Number(o.dosis_mg)} mg`, o.frecuencia]) || "Antidiabético",
    })),
    ...otros.map((o) => ({ tipo: "otro", clase: "Otro medicamento", r: o, nombre: texto([o.descripcion, o.dosis]) })),
  ];
  return filas.sort((a, b) => dia(b.r.fecha_inicio).localeCompare(dia(a.r.fecha_inicio)) || b.r.id - a.r.id);
}

/** Historial de tratamientos con fecha de inicio y fin. Con `editable` se puede finalizar o corregir la fecha final. */
export default function HistorialTratamiento({ pacienteId, editable = true, onCambio }) {
  const [filas, setFilas] = useState(null);
  const [editando, setEditando] = useState(null); // { clave, fecha }
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [nuevo, setNuevo] = useState(NUEVO_OTRO);

  const cargar = () => getTratamiento(pacienteId)
    .then((r) => setFilas(unir(r.data)))
    .catch(() => setError("No se pudo cargar el historial de tratamientos"));

  useEffect(() => { cargar(); }, [pacienteId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function guardar(fila) {
    setGuardando(true);
    setError("");
    try {
      await finalizarTratamiento(pacienteId, { tipo: fila.tipo, id: fila.r.id, fecha_fin: editando.fecha });
      setEditando(null);
      await cargar();
      onCambio?.();
    } catch (e) {
      setError(e.response?.data?.error || "No se pudo guardar la fecha");
    } finally {
      setGuardando(false);
    }
  }

  async function agregarOtro() {
    setGuardando(true);
    setError("");
    try {
      await createTratamientoOtx(pacienteId, {
        ...nuevo, descripcion: nuevo.descripcion.trim(),
        fecha_inicio: nuevo.fecha_inicio || hoyISO(), activo: nuevo.fecha_fin ? 0 : 1,
      });
      setNuevo(NUEVO_OTRO);
      await cargar();
      onCambio?.();
    } catch (e) {
      setError(e.response?.data?.error || "No se pudo agregar el medicamento");
    } finally {
      setGuardando(false);
    }
  }

  const campoNuevo = (campo, label, props = {}) => (
    <div className="form-group" style={{ flex: "1 1 160px", margin: 0 }}>
      <label className="form-label">{label}</label>
      <input value={nuevo[campo]} onChange={(e) => setNuevo((n) => ({ ...n, [campo]: e.target.value }))} {...props} />
    </div>
  );

  if (!filas) return <p style={{ fontSize: 13, color: error ? "#dc2626" : "#94a3b8" }}>{error || "Cargando historial…"}</p>;
  const tabla = (lista, columna, vacio) => !lista.length
    ? <p style={{ fontSize: 13, color: "#94a3b8", margin: "0 0 10px" }}>{vacio}</p>
    : (
      <div className="table-wrapper" style={{ maxHeight: 320, overflow: "auto" }}>
        <table className="tabla">
          <thead>
            <tr><th>{columna}</th><th>Fecha de inicio</th><th>Fecha de término</th>{editable && <th></th>}</tr>
          </thead>
          <tbody>
            {lista.map((f) => {
              const clave = `${f.tipo}-${f.r.id}`;
              const fin = dia(f.r.fecha_fin);
              const activo = !fin && Number(f.r.activo) === 1;
              const abierta = editando?.clave === clave;
              return (
                <tr key={clave}>
                  <td>{f.nombre}{f.tipo === "oral" && <span style={{ color: "#94a3b8" }}> · oral</span>}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{dia(f.r.fecha_inicio) || "Sin fecha"}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {abierta ? (
                      <input type="date" value={editando.fecha} min={dia(f.r.fecha_inicio) || undefined} onChange={(e) => setEditando({ clave, fecha: e.target.value })} />
                    ) : activo ? (
                      <span style={{ background: "#dcfce7", color: "#166534", borderRadius: 20, padding: "2px 10px", fontSize: 12, fontWeight: 600 }}>En curso</span>
                    ) : fin || <span style={{ color: "#94a3b8" }}>Sin fecha</span>}
                  </td>
                  {editable && (
                    <td style={{ whiteSpace: "nowrap", textAlign: "right" }}>
                      {abierta ? (
                        <>
                          <button type="button" className="btn btn-primary btn-sm" disabled={!editando.fecha || guardando} onClick={() => guardar(f)}>Guardar</button>{" "}
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditando(null)}>Cancelar</button>
                        </>
                      ) : (
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditando({ clave, fecha: fin || hoyISO() })}>
                          {activo ? "Finalizar" : "Cambiar fecha"}
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );

  return (
    <div style={{ marginBottom: 16 }}>
      {error && <p style={{ color: "#dc2626", fontSize: 13 }}>{error}</p>}
      <div style={{ ...titulo, marginTop: 0 }}>Insulina y antidiabéticos</div>
      {tabla(filas.filter((f) => f.tipo !== "otro"), "Tratamiento", "Sin tratamientos registrados.")}

      <div style={titulo}>Otros medicamentos</div>
      {tabla(filas.filter((f) => f.tipo === "otro"), "Medicamento", "Sin otros medicamentos registrados.")}

      {editable && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end", marginTop: 10 }}>
          {campoNuevo("descripcion", "Medicamento", { type: "text", list: "otros-medicamentos", placeholder: "ej. Levotiroxina" })}
          <datalist id="otros-medicamentos">{COMUNES.map((m) => <option key={m} value={m} />)}</datalist>
          {campoNuevo("dosis", "Dosis", { type: "text" })}
          {campoNuevo("fecha_inicio", "Fecha de inicio", { type: "date", value: nuevo.fecha_inicio || hoyISO() })}
          {campoNuevo("fecha_fin", "Fecha de término (si ya terminó)", { type: "date", min: nuevo.fecha_inicio || undefined })}
          <button type="button" className="btn btn-secondary btn-sm" disabled={!nuevo.descripcion.trim() || guardando} onClick={agregarOtro}>
            + Agregar medicamento
          </button>
        </div>
      )}
    </div>
  );
}
