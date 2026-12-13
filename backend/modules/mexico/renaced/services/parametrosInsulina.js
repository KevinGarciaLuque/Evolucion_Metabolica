// Parámetros de insulina de un tratamiento (tratamiento.parametros_insulina, JSON en texto).
// Los de "horario" son listas de { hora, valor }; los demás, un solo dato.
export const HORARIOS = [["ric", "RIC", "1 U : {v} g"], ["fc", "Factor de corrección", "1 U : {v} mg/dl"], ["meta", "Meta", "{v} mg/dl"]];
export const SIMPLES = [
  ["sistema", "Sistema", ""], ["insulina_activa", "Insulina activa", " h"], ["basal_max", "Basal máxima", " U/h"],
  ["bolo_max", "Bolo máximo", " U"], ["objetivo", "Objetivo", " mg/dl"],
];

const corto = (v) => String(v ?? "").trim().slice(0, 30);

/** Objeto limpio, solo con las claves conocidas que traen dato. */
export function limpiarParametros(p) {
  if (typeof p === "string") {
    try { p = JSON.parse(p); } catch { return {}; }
  }
  const limpio = {};
  for (const [k] of HORARIOS) {
    const filas = (Array.isArray(p?.[k]) ? p[k] : [])
      .map((f) => ({ hora: corto(f?.hora), valor: corto(f?.valor) }))
      .filter((f) => f.valor)
      .slice(0, 12);
    if (filas.length) limpio[k] = filas;
  }
  for (const [k] of SIMPLES) if (corto(p?.[k])) limpio[k] = corto(p[k]);
  return limpio;
}

/** Texto legible, por ejemplo para Excel: "RIC: 00:00 1 U : 10 g · Insulina activa: 3 h". */
export function textoParametros(valor) {
  const p = limpiarParametros(valor);
  return [
    ...HORARIOS.filter(([k]) => p[k]).map(([k, nombre, formato]) =>
      `${nombre}: ${p[k].map((f) => `${f.hora ? `${f.hora} ` : ""}${formato.replace("{v}", f.valor)}`).join(", ")}`),
    ...SIMPLES.filter(([k]) => p[k]).map(([k, nombre, unidad]) => `${nombre}: ${p[k]}${unidad}`),
  ].join(" · ");
}
