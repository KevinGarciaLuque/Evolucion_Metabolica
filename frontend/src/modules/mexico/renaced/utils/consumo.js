// Consumo de tabaco, alcohol y vapeo: se captura cantidad + frecuencia y aquí se calculan las equivalencias.

export const FRECUENCIAS = [["DIARIO", "Diario"], ["SEMANAL", "Semanal"], ["MENSUAL", "Mensual"]];
const DIAS = { DIARIO: 1, SEMANAL: 7, MENSUAL: 30 };
const GRAMOS_POR_COPA = 13; // alcohol puro de una bebida estándar

export const SUSTANCIAS = [
  { campo: "tabaco", nombre: "Tabaco", unidad: "cigarros", cantidad: "Cigarros" },
  { campo: "alcohol", nombre: "Alcohol", unidad: "copas", cantidad: "Copas (bebidas estándar)" },
  { campo: "vape", nombre: "Vapeador (vape)", unidad: "inhalaciones", cantidad: "Inhalaciones (caladas)" },
];

const numero = (n) => Number(n.toFixed(1)).toLocaleString("es-MX");

/**
 * Frases con el consumo calculado de una sustancia ("tabaco" | "alcohol" | "vape").
 * Devuelve [] si no consume o faltan la cantidad o la frecuencia.
 */
export function calcularConsumo(registro, campo) {
  const cantidad = Number(registro?.[`${campo}_cantidad`]);
  const dias = DIAS[registro?.[`${campo}_frecuencia`]];
  if (registro?.[campo] !== "SI" || !dias || !(cantidad > 0)) return [];

  const { unidad } = SUSTANCIAS.find((s) => s.campo === campo);
  const porDia = cantidad / dias;
  const frases = [`${numero(porDia)} ${unidad} al día · ${numero(porDia * 7)} a la semana · ${numero(porDia * 30)} al mes`];

  if (campo === "tabaco") {
    const anios = Number(registro.tabaco_anios);
    // Índice tabáquico = cigarros al día × años fumando / 20
    if (anios > 0) frases.push(`Índice tabáquico: ${numero((porDia * anios) / 20)} paquetes-año`);
  }
  if (campo === "alcohol") {
    frases.push(`≈ ${numero(porDia * 7 * GRAMOS_POR_COPA)} g de alcohol puro a la semana`);
  }
  return frases;
}

/** Texto de una sustancia para el historial: "Sí · 2 cigarros al día · …" */
export function textoConsumo(registro, campo) {
  const respuesta = { SI: "Sí", NO: "No", SD: "Se desconoce" }[registro?.[campo]] || registro?.[campo];
  return [respuesta, ...calcularConsumo(registro, campo)].filter(Boolean).join(" · ");
}
