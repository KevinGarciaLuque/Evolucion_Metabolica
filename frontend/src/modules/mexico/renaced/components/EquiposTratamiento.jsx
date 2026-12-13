import { useEffect, useState } from "react";
import { getCatalogosDispositivos } from "../api/renacedApi";

// Marca y modelo de la microinfusora (solo si el dispositivo es microinfusora) y del monitor continuo
export default function EquiposTratamiento({ valores, onChange }) {
  const [cat, setCat] = useState({ microinfusoras: [], modelosMicroinfusora: [], monitores: [], modelosMonitor: [] });

  useEffect(() => {
    getCatalogosDispositivos().then((r) => setCat(r.data)).catch(() => {});
  }, []);

  const lista = (etiqueta, campo, opciones, limpiar, deshabilitado = false) => (
    <div className="form-group" style={{ margin: 0 }}>
      <label style={{ fontSize: 12 }}>{etiqueta}</label>
      <select value={valores[campo]} disabled={deshabilitado}
        onChange={(e) => { onChange(campo, e.target.value); if (limpiar) onChange(limpiar, ""); }}>
        <option value="">— Seleccionar —</option>
        {opciones.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
      </select>
    </div>
  );
  const deMarca = (modelos, marca) => modelos.filter((m) => String(m.marca_id) === String(marca));
  const modelosMicro = deMarca(cat.modelosMicroinfusora, valores.microinfusora_id);
  const modelosMonitor = deMarca(cat.modelosMonitor, valores.monit_glucosa_id);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 14, marginTop: 14 }}>
      {String(valores.dispositivo_id) === "3" && (
        <>
          {lista("Marca de microinfusora", "microinfusora_id", cat.microinfusoras, "sub_microinfusora_id")}
          {lista("Modelo de microinfusora", "sub_microinfusora_id", modelosMicro, null, !modelosMicro.length)}
        </>
      )}
      {lista("Monitor continuo de glucosa", "monit_glucosa_id", cat.monitores, "sub_monit_glucosa_id")}
      {lista("Modelo de sensor", "sub_monit_glucosa_id", modelosMonitor, null, !modelosMonitor.length)}
    </div>
  );
}
