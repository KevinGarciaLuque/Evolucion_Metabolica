// Parámetros de insulina de un tratamiento: se guardan como JSON en tratamiento.parametros_insulina.
export const HORARIOS = [
  { clave: "ric", nombre: "Relación insulina : carbohidratos (RIC)", corto: "RIC", antes: "1 U :", despues: "g", ejemplo: "10" },
  { clave: "fc", nombre: "Factor de corrección (FC)", corto: "Factor de corrección", antes: "1 U :", despues: "mg/dl", ejemplo: "30" },
  { clave: "meta", nombre: "Meta de glucosa", corto: "Meta", antes: "", despues: "mg/dl", ejemplo: "90-110" },
];
export const SIMPLES = [
  { clave: "insulina_activa", nombre: "Insulina activa (horas)", corto: "Insulina activa", unidad: " h", ejemplo: "3" },
  { clave: "sistema", nombre: "Sistema de la microinfusora", corto: "Sistema", unidad: "", bomba: true },
  { clave: "basal_max", nombre: "Basal máxima (U/h)", corto: "Basal máxima", unidad: " U/h", ejemplo: "2", bomba: true },
  { clave: "bolo_max", nombre: "Bolo máximo (U)", corto: "Bolo máximo", unidad: " U", ejemplo: "15", bomba: true },
  { clave: "objetivo", nombre: "Objetivo del sistema (mg/dl)", corto: "Objetivo", unidad: " mg/dl", ejemplo: "100", bomba: true },
];
export const SISTEMAS = ["Modo manual", "SmartGuard (Medtronic)", "Control-IQ (Tandem)", "Basal-IQ (Tandem)", "Omnipod 5", "CamAPS FX", "Loop / AAPS", "Otro"];

export const hayParametros = (p) =>
  !!p && (HORARIOS.some(({ clave }) => p[clave]?.some((f) => f.valor)) || SIMPLES.some(({ clave }) => p[clave]));

/** Líneas legibles de los parámetros guardados (texto JSON u objeto). */
export function lineasParametros(valor) {
  let p = valor;
  if (typeof p === "string") {
    try { p = JSON.parse(p); } catch { return []; }
  }
  if (!p) return [];
  const simples = SIMPLES.filter(({ clave }) => p[clave]).map((s) => `${s.corto}: ${p[s.clave]}${s.unidad}`);
  const porHora = HORARIOS.filter(({ clave }) => p[clave]?.length).map(({ clave, corto, antes, despues }) =>
    `${corto}: ${p[clave].map((f) => `${f.hora ? `${f.hora} → ` : ""}${antes ? `${antes} ` : ""}${f.valor} ${despues}`).join(", ")}`);
  return [...porHora, ...simples];
}
