// Detalle de un reporte de monitoreo continuo, agrupado en columnas. Los datos propios de cada
// monitor llegan en `extras` ({ label, valor }); lo que no esté en un grupo cae en "Glucosa".

const SENSOR = ["Tiempo sensor activo", "Uso de SmartGuard", "Modo manual", "Control-IQ activo", "Control-IQ apagado",
  "Bomba inactiva", "Escaneos / día", "Días con datos", "Calibraciones por día"];

const INSULINA = ["Dosis diaria total", "Basal", "Bolo", "Bolo de comida", "Bolo de corrección", "Autocorrección",
  "Auto-bolo Control-IQ", "Carbohidratos introducidos / comida", "Carbohidratos introducidos / día", "Comidas introducidas / día"];

const ANTERIOR = "Anterior: ";

export default function DetalleEscaneo({ escaneo: e }) {
  const dato = (label, valor, sufijo = "") => (valor == null ? [] : [{ label, valor: `${valor}${sufijo}` }]);
  const todos = [
    ...dato("Tiempo sensor activo", e.tiempo_activo, " %"),
    ...dato("Muy alto (>250)", e.tar_muy_alto, " %"),
    ...dato("Alto (181–250)", e.tar_alto, " %"),
    ...dato("Bajo (54–69)", e.tbr_bajo, " %"),
    ...dato("Muy bajo (<54)", e.tbr_muy_bajo, " %"),
    ...dato("Desviación estándar", e.desv_std, " mg/dL"),
    ...dato("GRI", e.gri),
    ...dato("Escaneos / día", e.escaneos_dia),
    ...dato("Eventos de hipoglucemia", e.eventos_hipoglucemia),
    ...dato("Duración prom. hipoglucemia", e.duracion_hipoglucemia, " min"),
    ...(e.extras || []),
  ];

  const tipoInforme = todos.find((x) => x.label === "Tipo de informe");
  const periodoAnterior = todos.find((x) => x.label === "Periodo anterior");
  const esAnterior = (x) => x.label === "Periodo anterior" || x.label.startsWith(ANTERIOR);
  const resto = todos.filter((x) => x !== tipoInforme);
  const enOrden = (lista) => lista.flatMap((l) => resto.filter((x) => x.label === l));

  // En los reportes de Medtronic con SmartGuard el valor basal incluye la basal automática
  const esSmartGuard = resto.some((x) => x.label === "Uso de SmartGuard");
  const nombre = (l) => (l === "Basal" && esSmartGuard ? "Basal / basal automática" : l);

  const anteriores = resto.filter((x) => x.label.startsWith(ANTERIOR)).map((x) => {
    const corto = x.label.slice(ANTERIOR.length);
    return { label: corto.charAt(0).toUpperCase() + corto.slice(1), valor: x.valor };
  });

  const columnas = [
    { titulo: "Sensor y sistema", filas: enOrden(SENSOR) },
    { titulo: "Insulina y carbohidratos", filas: enOrden(INSULINA) },
    { titulo: "Glucosa", filas: resto.filter((x) => !SENSOR.includes(x.label) && !INSULINA.includes(x.label) && !esAnterior(x)) },
    { titulo: "Periodo anterior", nota: periodoAnterior?.valor, filas: anteriores },
  ].filter((c) => c.filas.length > 0);

  return (
    <div style={{ padding: "8px 4px", fontSize: 13 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 12 }}>
        {columnas.map((c) => (
          <div key={c.titulo} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, padding: "10px 14px" }}>
            <div style={{ fontWeight: 700, color: "#6366f1", marginBottom: 4 }}>{c.titulo}</div>
            {c.nota && <div style={{ color: "#64748b", fontSize: 12, marginBottom: 4 }}>{c.nota}</div>}
            {c.filas.map((x, i) => (
              <div key={x.label} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "5px 0", borderTop: i ? "1px solid #f1f5f9" : "none" }}>
                <span style={{ color: "#64748b" }}>{nombre(x.label)}</span>
                <strong style={{ textAlign: "right", color: "#0f172a" }}>{x.valor}</strong>
              </div>
            ))}
          </div>
        ))}
      </div>
      {tipoInforme && <div style={{ color: "#64748b", fontSize: 12, marginTop: 8 }}>Tipo de informe: {tipoInforme.valor}</div>}
    </div>
  );
}
