// Embarazos previos (antecedentes ginecobstétricos): una fila por gesta, según el número de embarazos.
// Se guardan en antecedente_embarazo; los del sistema anterior están en la misma tabla.
export const MAX_GESTAS = 10;
export const DESENLACES = { P: "Parto", C: "Cesárea", A: "Aborto", O: "Otro" };
export const CON_DIABETES = { SI: "SI", NO: "NO", SD: "SE DESCONOCE" };

const VACIA = { desenlace: "", fecha: "", con_diabetes: "" };

export const filasDeGestas = (numero, filas = []) =>
  Array.from({ length: Math.min(Math.max(parseInt(numero, 10) || 0, 0), MAX_GESTAS) }, (_, i) => ({ ...VACIA, ...filas[i] }));

const tieneDatos = (f) => Boolean(f && (f.desenlace || f.fecha || f.con_diabetes));

export default function EmbarazosPrevios({ numero, filas = [], onChange }) {
  const visibles = filasDeGestas(numero, filas);
  const porQuitar = numero === "" || numero == null ? 0 : filas.slice(visibles.length).filter(tieneDatos).length;

  const cambiar = (i, campo, valor) => {
    const nuevas = [...filas];
    nuevas[i] = { ...VACIA, ...nuevas[i], [campo]: valor };
    onChange(nuevas);
  };

  return (
    <div style={{ marginTop: 14 }}>
      {porQuitar > 0 && (
        <p role="alert" style={{ margin: "0 0 8px", fontSize: 13, color: "#b45309" }}>
          Al guardar se quitarán {porQuitar} embarazo(s) que ya tenían datos. Revisa el número de embarazos.
        </p>
      )}
      {visibles.length === 0 ? (
        <p style={{ margin: 0, fontSize: 13, color: "#94a3b8" }}>Escribe el número de embarazos para capturar el desenlace de cada uno.</p>
      ) : (
        <>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Embarazos previos</div>
          <p style={{ margin: "0 0 8px", fontSize: 12, color: "#94a3b8" }}>Si no se conoce el día, usa el 15; si no se conoce el mes, junio.</p>
          <div className="table-wrapper">
            <table className="tabla">
              <thead><tr><th>Gesta</th><th>Desenlace</th><th>Fecha</th><th>¿Embarazo con diabetes?</th></tr></thead>
              <tbody>
                {visibles.map((f, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>
                      <select aria-label={`Desenlace de la gesta ${i + 1}`} value={f.desenlace || ""} onChange={(e) => cambiar(i, "desenlace", e.target.value)}>
                        <option value="">—</option>
                        {Object.entries(DESENLACES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                    </td>
                    <td><input type="date" aria-label={`Fecha de la gesta ${i + 1}`} value={f.fecha || ""} onChange={(e) => cambiar(i, "fecha", e.target.value)} /></td>
                    <td>
                      <select aria-label={`Diabetes en la gesta ${i + 1}`} value={f.con_diabetes || ""} onChange={(e) => cambiar(i, "con_diabetes", e.target.value)}>
                        <option value="">—</option>
                        {Object.entries(CON_DIABETES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
