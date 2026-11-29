// Nombres y apellidos de pacientes: siempre en MAYÚSCULAS, sin espacios sobrantes (acentos y Ñ se conservan).
export const mayusNombre = (v) => {
  if (v === undefined || v === null) return v;
  const t = String(v).replace(/\s+/g, " ").trim().toLocaleUpperCase("es-MX");
  return t;
};
