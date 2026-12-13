import { FRECUENCIAS, SUSTANCIAS, calcularConsumo } from "../utils/consumo";

const SINOSD = [["", "—"], ["SI", "Sí"], ["NO", "No"], ["SD", "Se desconoce"]];
const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 14 };

function Campo({ label, children }) {
  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      {children}
    </div>
  );
}

function Respuesta({ label, valor, onChange }) {
  return (
    <Campo label={label}>
      <select value={valor} onChange={(e) => onChange(e.target.value)}>
        {SINOSD.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
      </select>
    </Campo>
  );
}

/** Campos de toxicomanías. `valor` es el registro del formulario y `onChange` recibe el registro completo. */
export default function ToxicomaniasCampos({ valor, onChange }) {
  const set = (campo, v) => onChange({ ...valor, [campo]: v });

  // Al responder distinto de "Sí" se borra el detalle del consumo
  const responder = (campo, v) => onChange({
    ...valor,
    [campo]: v,
    ...(v !== "SI" && {
      [`${campo}_frecuencia`]: "", [`${campo}_cantidad`]: "",
      ...(campo === "tabaco" && { tabaco_anios: "" }),
    }),
  });

  return (
    <div>
      {SUSTANCIAS.map(({ campo, nombre, cantidad }) => {
        const calculo = calcularConsumo(valor, campo);
        return (
          <div key={campo} style={{ marginBottom: 14, paddingBottom: 12, borderBottom: "1px solid #f1f5f9" }}>
            <div style={grid}>
              <Respuesta label={nombre} valor={valor[campo]} onChange={(v) => responder(campo, v)} />
              {valor[campo] === "SI" && (
                <>
                  <Campo label="Frecuencia">
                    <select value={valor[`${campo}_frecuencia`]} onChange={(e) => set(`${campo}_frecuencia`, e.target.value)}>
                      <option value="">— Seleccionar —</option>
                      {FRECUENCIAS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
                    </select>
                  </Campo>
                  <Campo label={cantidad}>
                    <input type="number" min="0" max="9999" step="0.5" value={valor[`${campo}_cantidad`]} onChange={(e) => set(`${campo}_cantidad`, e.target.value)} />
                  </Campo>
                  {campo === "tabaco" && (
                    <Campo label="Años fumando">
                      <input type="number" min="0" max="99" step="0.5" value={valor.tabaco_anios} onChange={(e) => set("tabaco_anios", e.target.value)} />
                    </Campo>
                  )}
                </>
              )}
            </div>
            {calculo.length > 0 && (
              <div style={{ marginTop: 8, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: "8px 12px", fontSize: 13, color: "#334155" }}>
                <strong>Consumo:</strong> {calculo.join(" · ")}
              </div>
            )}
          </div>
        );
      })}
      <div style={grid}>
        <Respuesta label="Drogas" valor={valor.drogas} onChange={(v) => set("drogas", v)} />
        <div className="form-group" style={{ gridColumn: "span 2" }}>
          <label className="form-label">Observaciones</label>
          <input type="text" value={valor.observaciones} onChange={(e) => set("observaciones", e.target.value)} />
        </div>
      </div>
    </div>
  );
}
