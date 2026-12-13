// Perfiles de RENACED México y su equivalencia con los niveles del sistema anterior (PHP).
// Los permisos reales se aplican en el servidor (middlewares/scopeClinica.js); esto es solo para mostrar.

export const PERFIL_NACIONAL = 7;
export const PERFIL_ESTATAL = 8;
export const PERFILES_CONSULTA = [PERFIL_NACIONAL, PERFIL_ESTATAL]; // solo lectura y sin identidad del paciente

export const PERFIL_LABEL = {
  1: "Administrador", 2: "Médico", 3: "Asistente", 4: "Enfermera", 5: "Investigador de Clínica",
  6: "Administrador de Clínica", 7: "Consulta nacional", 8: "Consulta estatal",
};

export const esPerfilConsulta = (perfilId) => PERFILES_CONSULTA.includes(Number(perfilId));

// Estados con clave INEGI (la que usa el catálogo de establecimientos de salud)
export const ESTADOS_INEGI = [
  ["01", "Aguascalientes"], ["02", "Baja California"], ["03", "Baja California Sur"], ["04", "Campeche"],
  ["05", "Coahuila"], ["06", "Colima"], ["07", "Chiapas"], ["08", "Chihuahua"], ["09", "Ciudad de México"],
  ["10", "Durango"], ["11", "Guanajuato"], ["12", "Guerrero"], ["13", "Hidalgo"], ["14", "Jalisco"],
  ["15", "Estado de México"], ["16", "Michoacán"], ["17", "Morelos"], ["18", "Nayarit"], ["19", "Nuevo León"],
  ["20", "Oaxaca"], ["21", "Puebla"], ["22", "Querétaro"], ["23", "Quintana Roo"], ["24", "San Luis Potosí"],
  ["25", "Sinaloa"], ["26", "Sonora"], ["27", "Tabasco"], ["28", "Tamaulipas"], ["29", "Tlaxcala"],
  ["30", "Veracruz"], ["31", "Yucatán"], ["32", "Zacatecas"],
];

// Nombre a mostrar de un paciente: los perfiles de consulta no reciben nombre, solo el folio.
export const nombrePaciente = (p) =>
  p?.nombre ? [p.nombre, p.ap_pat, p.ap_mat].filter(Boolean).join(" ") : `Paciente ${p?.folio_renaced ?? p?.id ?? ""}`.trim();

// Los perfiles de consulta no modifican nada (el Super Admin que entra como ellos sí)
export const esSoloLectura = (usuario) => esPerfilConsulta(usuario?.perfil_id) && !usuario?.super_admin;
