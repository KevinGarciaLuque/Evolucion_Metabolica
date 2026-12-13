// Métodos anticonceptivos de Antecedentes G.O. Se pueden marcar varios y se guardan como texto
// separado por "; " en antecedentes_go.mac_metodos.
const GRUPOS = [
  ["Hormonal combinado (con estrógeno)", ["Pastilla combinada", "Parche", "Anillo vaginal", "Inyección mensual"]],
  ["Hormonal solo progestina", ["Pastilla de progestina", "Inyección trimestral", "Implante"]],
  ["Dispositivo intrauterino", ["DIU de cobre", "DIU hormonal"]],
  ["Barrera", ["Condón masculino", "Condón femenino", "Diafragma"]],
  ["Definitivo", ["Ligadura de trompas", "Vasectomía de la pareja"]],
  ["Otro", ["Ritmo", "Coito interrumpido", "Otro método"]],
];

export default function MetodosAnticonceptivos({ valor, onChange }) {
  const marcados = String(valor || "").split("; ").filter(Boolean);
  const alternar = (metodo) => {
    const nuevos = marcados.includes(metodo) ? marcados.filter((m) => m !== metodo) : [...marcados, metodo];
    onChange(nuevos.join("; "));
  };

  return (
    <div style={{ marginTop: 14, border: "1px solid #e2e8f0", borderRadius: 10, padding: "12px 14px" }}>
      <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 10 }}>
        ¿Qué método usa? <span style={{ fontWeight: 400, color: "#94a3b8" }}>puede marcar más de uno</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14 }}>
        {GRUPOS.map(([grupo, metodos]) => (
          <div key={grupo}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#ec4899", marginBottom: 4 }}>{grupo}</div>
            {metodos.map((m) => (
              <label key={m} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 13, padding: "3px 0", cursor: "pointer", fontWeight: 400 }}>
                <input type="checkbox" checked={marcados.includes(m)} onChange={() => alternar(m)} /> {m}
              </label>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
