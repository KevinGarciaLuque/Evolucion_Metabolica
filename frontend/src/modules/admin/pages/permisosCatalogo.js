// Catálogo de módulos que el Super Admin puede habilitar/deshabilitar por país y por usuario.
// Debe reflejar MODULOS_VALIDOS_TENANT en backend/modules/admin/controllers/tenantUsuarios.controller.js.
// "Importar BD" NO está aquí a propósito: es exclusivo del Super Admin y no se puede asignar.

export const GRUPOS = [
  { id: "principal",   nombre: "Principal" },
  { id: "clinico",     nombre: "Atención clínica" },
  { id: "herramientas", nombre: "Herramientas" },
  { id: "analisis",    nombre: "Análisis y reportes" },
  { id: "admin",       nombre: "Administración" },
];

const HONDURAS = [
  { clave: "dashboard",        nombre: "Dashboard",         grupo: "principal",    desc: "Resumen general y gráficas" },
  { clave: "consolidado",      nombre: "Consolidado",       grupo: "principal",    desc: "Vista consolidada de indicadores" },
  { clave: "pacientes",        nombre: "Pacientes",         grupo: "clinico",      desc: "Expedientes, alta y edición de pacientes" },
  { clave: "consultas",        nombre: "Consultas",         grupo: "clinico",      desc: "Hoja de consulta e historial" },
  { clave: "mensajes",         nombre: "Mensajes",          grupo: "clinico",      desc: "Mensajería con pacientes" },
  { clave: "analisis",         nombre: "Analizar PDF",      grupo: "herramientas", desc: "Lectura automática de exámenes en PDF" },
  { clave: "importaciones",    nombre: "Importación HEU",   grupo: "herramientas", desc: "Importar datos desde archivos HEU" },
  { clave: "backup_pacientes", nombre: "Backup Pacientes",  grupo: "herramientas", desc: "Respaldo y descarga de pacientes" },
  { clave: "mapa",             nombre: "Mapa",              grupo: "analisis",     desc: "Distribución geográfica de pacientes" },
  { clave: "reportes",         nombre: "Reportes",          grupo: "analisis",     desc: "Reportes y exportaciones" },
  { clave: "permisos",         nombre: "Permisos",          grupo: "admin",        desc: "Gestionar permisos del país" },
  { clave: "usuarios",         nombre: "Usuarios",          grupo: "admin",        desc: "Alta y administración de usuarios" },
  { clave: "auditoria",        nombre: "Auditoría",         grupo: "admin",        desc: "Bitácora de acciones del sistema" },
];

const RENACED = [
  { clave: "dashboard",    nombre: "Dashboard",    grupo: "principal",    desc: "Resumen general y gráficas del país" },
  { clave: "pacientes",    nombre: "Pacientes",    grupo: "clinico",      desc: "Expedientes, alta y edición de pacientes" },
  { clave: "consultas",    nombre: "Consultas",    grupo: "clinico",      desc: "Hoja de consulta, historial y laboratorios" },
  { clave: "importar_pdf", nombre: "Importar PDF", grupo: "herramientas", desc: "Botón para leer historia clínica, notas de evolución y recetas desde un PDF" },
  { clave: "mapa",         nombre: "Mapa",         grupo: "analisis",     desc: "Distribución geográfica de pacientes" },
  { clave: "reportes",     nombre: "Reportes",     grupo: "analisis",     desc: "Reportes y exportaciones a Excel / CSV" },
  { clave: "clinicas",     nombre: "Clínicas",     grupo: "admin",        desc: "Alta y administración de clínicas" },
  { clave: "usuarios",     nombre: "Usuarios",     grupo: "admin",        desc: "Alta y administración de usuarios" },
];

export function catalogoModulos(codigo) {
  return codigo === "hn" ? HONDURAS : RENACED;
}

export function agruparModulos(catalogo) {
  return GRUPOS
    .map((g) => ({ ...g, modulos: catalogo.filter((m) => m.grupo === g.id) }))
    .filter((g) => g.modulos.length > 0);
}

export const PERFIL_LABELS = {
  1: "Administrador", 2: "Médico", 3: "Asistente", 4: "Enfermera", 5: "Investigador",
  6: "Admin. de Clínica", 7: "Consulta nacional", 8: "Consulta estatal",
};

// Roles de RENACED México (informativo, para el Super Admin): qué hace cada uno y a qué nivel del sistema anterior equivale.
// Los permisos reales los aplica el servidor (backend/modules/mexico/renaced/middlewares/scopeClinica.js).
export const ROLES_RENACED = [
  { id: 1, nombre: "Administrador", antiguo: "Root / administración del país",
    alcance: "Todas las clínicas del país", identidad: "Ve nombre y datos del paciente", escritura: "Lee y modifica todo",
    gestion: "Clínicas y Usuarios solo si el Super Admin le da permiso" },
  { id: 6, nombre: "Administrador de Clínica", antiguo: "UNIDAD MÉDICA (responsable de la clínica)", menuAntiguo: "Bandeja, nuevo paciente, búsqueda, recursos humanos, reportes de la unidad",
    alcance: "Solo su clínica", identidad: "Ve nombre y datos del paciente", escritura: "Lee y modifica pacientes de su clínica",
    gestion: "Crea y administra al personal de su clínica (con permiso del Super Admin)" },
  { id: 2, nombre: "Médico", antiguo: "UNIDAD MÉDICA (tipo médico)",
    alcance: "Solo su clínica", identidad: "Ve nombre y datos del paciente", escritura: "Captura y edita expedientes, consultas, laboratorios", gestion: "—" },
  { id: 3, nombre: "Asistente", antiguo: "UNIDAD MÉDICA (tipo administrativo)",
    alcance: "Solo su clínica", identidad: "Ve nombre y datos del paciente", escritura: "Captura de expedientes de su clínica", gestion: "—" },
  { id: 4, nombre: "Enfermera", antiguo: "Sin equivalente (nuevo)",
    alcance: "Solo su clínica", identidad: "Ve nombre y datos del paciente", escritura: "Captura de expedientes de su clínica", gestion: "—" },
  { id: 5, nombre: "Investigador de Clínica", antiguo: "Sin equivalente (nuevo)",
    alcance: "Solo su clínica", identidad: "Ve nombre y datos del paciente", escritura: "Según los módulos que se le asignen", gestion: "—" },
  { id: 7, nombre: "Consulta nacional", antiguo: "NACIONAL (perfil 4)", menuAntiguo: "Bandeja y búsqueda de pacientes, tipos de pacientes, recursos humanos, reportes nacionales",
    alcance: "Todas las clínicas del país", identidad: "NO ve nombre, CURP, contacto, domicilio ni documentos firmados; se identifica por folio",
    escritura: "Solo lectura", gestion: "—" },
  { id: 8, nombre: "Consulta estatal", antiguo: "ESTATAL (perfil 5)", menuAntiguo: "Bandeja de pacientes, recursos humanos, reportes estatales",
    alcance: "Solo las clínicas de su estado", identidad: "NO ve nombre, CURP, contacto, domicilio ni documentos firmados; se identifica por folio",
    escritura: "Solo lectura", gestion: "—" },
];
