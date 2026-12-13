const SINOSD = [["", "—"], ["SI", "Sí"], ["NO", "No"], ["SD", "Se desconoce"]];
const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 14, alignItems: "end" };
const subtitulo = { fontSize: 12, fontWeight: 800, color: "#334155", textTransform: "uppercase", letterSpacing: "0.05em", margin: "0 0 10px", paddingBottom: 6, borderBottom: "1px solid #f1f5f9" };
const detalle = { ...grid, margin: "10px 0 16px", padding: 14, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10 };

/** Cuestionario de hipoglucemias y complicaciones agudas. `onChange(campo, valor)`. */
export default function EventosAgudosCampos({ valor, onChange, fecha }) {
  const pregunta = (campo, label) => (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <select value={valor[campo]} onChange={(e) => onChange(campo, e.target.value)}>
        {SINOSD.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
      </select>
    </div>
  );
  const entrada = (campo, label, props = {}) => (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <input value={valor[campo]} onChange={(e) => onChange(campo, e.target.value)} {...props} />
    </div>
  );
  // La fecha de un evento propone la de la consulta
  const fechaEvento = (campo, label) => entrada(campo, label, { type: "date", value: valor[campo] || fecha });

  return (
    <div>
      <div style={subtitulo}>Hipoglucemias</div>
      <div style={grid}>
        {pregunta("hipo_leve", "Hipoglucemia leve a moderada")}
        {valor.hipo_leve === "SI" && entrada("eventos_semana", "Número de eventos por semana", { type: "number", min: 0, max: 999 })}
        {pregunta("hipo_nivel1", "Entre 54 y 70 mg/dL")}
        {pregunta("hipo_nivel2", "Menor de 54 mg/dL")}
        {pregunta("hipo_inadvertida", "Inadvertida")}
      </div>

      <div style={{ ...grid, marginTop: 14 }}>{pregunta("hipo_severa", "Hipoglucemia severa")}</div>
      {valor.hipo_severa === "SI" && (
        <div style={detalle}>
          {fechaEvento("severa_fecha", "Fecha de la hipoglucemia severa")}
          {entrada("severa_causa", "Causa", { type: "text", maxLength: 500 })}
          {pregunta("convulsiones", "Convulsiones")}
          {pregunta("coma", "Coma")}
          {pregunta("perdida_conocimiento", "Pérdida del conocimiento")}
        </div>
      )}

      <div style={{ ...grid, marginTop: 14 }}>
        {pregunta("glucagon_disp", "¿Tiene glucagón disponible?")}
        {pregunta("glucagon_uso", "¿Usó glucagón en el último año?")}
        {valor.glucagon_uso === "SI" && fechaEvento("glucagon_fecha", "Fecha en que lo usó")}
      </div>

      <div style={{ ...subtitulo, marginTop: 22 }}>Complicaciones agudas</div>
      <div style={grid}>{pregunta("cetoacidosis", "Cetoacidosis diabética")}</div>
      {valor.cetoacidosis === "SI" && (
        <div style={detalle}>
          {fechaEvento("ceto_fecha", "Fecha de la cetoacidosis")}
          {entrada("ceto_causa", "Causa", { type: "text", maxLength: 500 })}
        </div>
      )}
      <div style={{ ...grid, marginTop: 14 }}>{pregunta("hospitalizacion", "Hospitalización")}</div>
      {valor.hospitalizacion === "SI" && (
        <div style={detalle}>
          {fechaEvento("hosp_fecha", "Fecha de hospitalización")}
          {entrada("hosp_dias", "Días hospitalizado", { type: "number", min: 0, max: 999 })}
          {entrada("hosp_causa", "Causa", { type: "text", maxLength: 500 })}
        </div>
      )}
    </div>
  );
}
