// Registro de cambios del sistema. Es la fuente única de las "Novedades" (botón ✨)
// y de la versión que se muestra en el pie del menú lateral.
//
// Regla: en CADA push se agrega una entrada NUEVA al inicio de este arreglo
// (versión semver: patch = correcciones, minor = funciones nuevas, major = cambios grandes).
//
// Cada entrada lleva `alcance`:
//   "global"   → cambio de toda la aplicación: lo ven todos los países.
//   "mexico"   → solo RENACED México.      "honduras" → solo SAAPD Honduras.
//   (un país nuevo = usar el nombre de su carpeta en modules/<pais>)
// Cada país ve en el panel las entradas "global" + las suyas. La versión (VERSION) es una sola para todos.
export const NOVEDADES = [
  {
    version: "1.49.0",
    alcance: "mexico",
    fecha: "2026-12-17",
    titulo: "Excel de la clínica con todas las consultas",
    cambios: [
      "En Reportes, el botón Descargar Excel baja el listado de la clínica con una fila por cada consulta de cada paciente",
      "La hoja Historial incluye todos los laboratorios, tratamientos, eventos y demás registros, cada uno con su fecha",
    ],
  },
  {
    version: "1.48.0",
    alcance: "mexico",
    fecha: "2026-12-16",
    titulo: "Varias consultas a la vez, borradores y edición",
    cambios: [
      "Abre varios pacientes en pestañas y agrega otro con el botón +",
      "La consulta se guarda sola como borrador: puedes terminarla después, incluso al día siguiente",
      "Botón Editar en el historial para corregir una consulta ya guardada",
      "Ahora se pueden leer PDF que vienen como imagen (notas de evolución de DataHealth): revisa los datos leídos",
    ],
  },
  {
    version: "1.47.1",
    alcance: "global",
    fecha: "2026-12-16",
    titulo: "Botón de música más visible",
    cambios: [
      "El botón de la música navideña ahora tiene ondas más grandes para que veas dónde apagarla",
    ],
  },
  {
    version: "1.47.0",
    alcance: "global",
    fecha: "2026-12-16",
    titulo: "Música navideña",
    cambios: [
      "La portada, las páginas web de los países y el inicio de sesión ahora tienen música navideña",
      "Con el botón rojo de abajo a la izquierda puedes subir, bajar o silenciar el volumen",
      "La música empieza en 15% y, si tu navegador la bloquea, suena con tu primer clic",
    ],
  },
  {
    version: "1.46.1",
    alcance: "mexico",
    fecha: "2026-12-15",
    titulo: "Guardar reportes de glucosa (CareLink)",
    cambios: [
      "Al guardar un reporte de monitoreo, las fechas y los números escritos a mano se aceptan en más formatos",
      "Si un dato no es válido, el aviso dice cuál campo corregir en lugar de un error genérico",
    ],
  },
  {
    version: "1.46.0",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Pendientes: Excel y nuevo diseño",
    cambios: [
      "La lista de Pendientes se descarga en Excel, con teléfono del paciente, médico y lo que le falta a cada uno",
      "Nuevo diseño con tarjetas por tipo de pendiente, colores y tiempo desde la última consulta",
    ],
  },
  {
    version: "1.45.0",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Pendientes de seguimiento por médico",
    cambios: [
      "Nueva sección Pendientes: cada médico ve a sus pacientes que necesitan consulta, HbA1c, revisión de ojos o pies, estudio de riñón o lípidos",
      "Se puede filtrar por pendiente, por médico y por la fecha de la última consulta, y abrir la consulta desde la lista",
    ],
  },
  {
    version: "1.44.1",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Importación de notas de evolución",
    cambios: [
      "Las notas de evolución del Instituto Nacional de Nutrición ahora llenan tratamiento con dosis, factor de corrección, medidas, presión y laboratorio",
      "LADA y MODY se reconocen como tales, con aviso si el código de la nota dice otra cosa",
      "Ya no se crean patologías falsas a partir del historial de hemoglobina glucosilada",
    ],
  },
  {
    version: "1.44.0",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Embarazos previos",
    cambios: [
      "En Antecedentes ginecobstétricos se capturan el número de embarazos y, por cada uno, el desenlace, la fecha y si fue con diabetes",
      "Los embarazos previos del sistema anterior ya se ven en la consulta y en la ficha del paciente",
      "En la ficha de pacientes hombres ya no aparecen las pestañas de antecedentes ginecobstétricos ni de embarazo",
    ],
  },
  {
    version: "1.43.3",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Lectura de reportes MCG",
    cambios: [
      "Se corrigió la lectura de un formato de FreeStyle Libre que dejaba vacío el tiempo en rango y mostraba mal la variabilidad",
      "Al importar, se avisa si ese periodo ya está guardado para el paciente",
      "Si no se puede leer el tiempo en rango, se pide revisarlo y el reporte ya no se marca como alto riesgo",
    ],
  },
  {
    version: "1.43.2",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Revisión de registros",
    cambios: [
      "Se revisaron los registros guardados antes de la corrección de las listas de tratamiento e institución: no se encontraron datos afectados",
    ],
  },
  {
    version: "1.43.1",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Usuarios de solo consulta",
    cambios: [
      "Los usuarios de solo consulta ya no ven los botones para agregar laboratorios ni para importar reportes",
      "La pantalla Importar MCG ya no se abre para usuarios de solo consulta",
    ],
  },
  {
    version: "1.43.0",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Temas de educación y actividad física",
    cambios: [
      "En Educación se marcan varios temas de una lista (alimentación, insulina, monitoreo, urgencias y vida diaria) o se escribe otro",
      "El educador se elige de la lista de médicos, o se escribe el nombre si es otra persona",
      "Actividad física: con los días por semana y los minutos por día se calculan solos los minutos por semana",
    ],
  },
  {
    version: "1.42.0",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Microinfusora, sensor y parámetros de insulina",
    cambios: [
      "En Tratamiento se elige la marca y el modelo de la microinfusora y del sensor de glucosa",
      "Nuevos parámetros de insulina: relación insulina-carbohidratos, factor de corrección y metas por horario, insulina activa, sistema y límites de la microinfusora",
      "Corrección importante: las listas de Terapia, Insulina (Glargina U300 y FiAsp) e Institución guardaban una opción distinta a la elegida. Revisa lo capturado antes en esos campos",
    ],
  },
  {
    version: "1.41.0",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Vitamina B12 en laboratorio",
    cambios: [
      "Nueva casilla de Vitamina B12 en el laboratorio de la consulta, que también se llena al subir el examen en PDF",
      "El historial de consultas ahora muestra todos los resultados de laboratorio capturados, como vitamina D, ácido úrico, anticuerpos y orina",
    ],
  },
  {
    version: "1.40.0",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Métodos anticonceptivos",
    cambios: [
      "En antecedentes ginecobstétricos, al marcar SI en método anticonceptivo se elige cuál usa: hormonal, DIU, barrera, definitivo u otro",
      "Se puede marcar más de un método y se ve en la ficha del paciente",
    ],
  },
  {
    version: "1.39.4",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Vida sexual activa en antecedentes ginecobstétricos",
    cambios: [
      "El campo que aparecía como VISA (vive en área de influencia) ahora se llama correctamente Vida sexual activa",
    ],
  },
  {
    version: "1.39.3",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Ajustes en Diagnóstico y Patologías",
    cambios: [
      "En Diagnóstico, peso, estatura e IMC ya no se capturan: solo se muestran cuando el registro los tiene",
      "En Patologías asociadas se captura solo el año estimado del diagnóstico",
    ],
  },
  {
    version: "1.39.2",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Reportes de monitoreo más legibles",
    cambios: [
      "El detalle de cada reporte de monitoreo se muestra en columnas: sensor y sistema, insulina y carbohidratos, glucosa y periodo anterior",
    ],
  },
  {
    version: "1.39.1",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Indicadores junto al Dashboard",
    cambios: [
      "En el menú, Indicadores aparece ahora justo debajo del Dashboard",
    ],
  },
  {
    version: "1.39.0",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Nueva pantalla de Indicadores",
    cambios: [
      "Pacientes por tipo de diabetes (tipo 1, LADA, MODY, pancreatectomía y demás) y su control de HbA1c",
      "Tiempo en rango, tratamiento y tecnología, complicaciones, eventos agudos y seguimiento pendiente",
      "Al tocar cualquier número se ve la lista de pacientes y se puede descargar en Excel",
      "Filtros por periodo, tipo, clínica, edad, sexo y estatus",
    ],
  },
  {
    version: "1.38.0",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Elegir el médico de la consulta",
    cambios: [
      "Al capturar una consulta se puede elegir otro médico, con aviso y confirmación antes de guardar",
      "El historial muestra quién capturó la consulta cuando no es el médico de la misma",
      "Las cuentas de solo lectura ya no ven los botones para crear, editar, borrar o subir archivos",
      "El cálculo de dosis de insulina ya no ofrece la opción Por equivalentes",
    ],
  },
  {
    version: "1.37.1",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Decimales en los resultados de laboratorio",
    cambios: [
      "Las casillas de laboratorio de la consulta aceptan decimales escritos con punto o con coma",
    ],
  },
  {
    version: "1.37.0",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Historial de tratamientos y medicamentos no insulínicos",
    cambios: [
      "Cada tratamiento muestra su fecha de inicio y de término, y se puede finalizar desde el historial",
      "Al registrar un tratamiento nuevo, el anterior queda finalizado con esa fecha",
      "Tabla de otros medicamentos con su fecha de inicio y de término",
      "Selección múltiple de medicamentos no insulínicos, con ezetimiba y las opciones para neuropatía",
    ],
  },
  {
    version: "1.36.0",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Eventos agudos completos y Estilo de vida con Educación",
    cambios: [
      "Eventos agudos pregunta lo mismo que el sistema anterior: hipoglucemias y sus manifestaciones, glucagón, cetoacidosis y hospitalización",
      "Las respuestas No también quedan guardadas en el historial del paciente",
      "Se pueden recuperar los datos de eventos del sistema anterior que faltaban, sin borrar nada",
      "Estilo de vida y Educación ahora están en una sola sección",
    ],
  },
  {
    version: "1.35.0",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Consumo de tabaco, alcohol y vapeador",
    cambios: [
      "En Toxicomanías se registra la cantidad de tabaco, alcohol y vape de forma diaria, semanal o mensual",
      "Se calcula solo cuánto consume al día, a la semana y al mes, y el índice tabáquico",
      "Nueva opción de vapeador (vape)",
    ],
  },
  {
    version: "1.34.0",
    alcance: "mexico",
    fecha: "2026-12-13",
    titulo: "Reportes nuevos: atenciones por periodo y expediente por paciente",
    cambios: [
      "Descarga en Excel las atenciones de un periodo, filtradas por clínica y fechas, con una fila por cada atención",
      "Descarga todos los datos y el historial de un paciente en una sola hoja de Excel",
      "La pantalla de Reportes y Exportación tiene un diseño nuevo, más claro",
    ],
  },
  {
    version: "1.33.2",
    alcance: "mexico",
    fecha: "2026-12-12",
    titulo: "Enlaces entre la plataforma y la página de RENACED México",
    cambios: [
      "Al elegir México en la plataforma se abre renaced-diabetestipo1.mx",
      "El botón Evolución Metabólica de la página de México vuelve a la página principal de la plataforma",
    ],
  },
  {
    version: "1.33.1",
    alcance: "mexico",
    fecha: "2026-12-12",
    titulo: "Página web e inicio de sesión en las direcciones de siempre",
    cambios: [
      "En renaced-diabetestipo1.mx se muestra la página web y en renaced-diabetestipo1.mx/registro/ el inicio de sesión",
    ],
  },
  {
    version: "1.33.0",
    alcance: "mexico",
    fecha: "2026-12-12",
    titulo: "RENACED México en su dominio de siempre",
    cambios: [
      "El sistema queda listo para usarse desde renaced-diabetestipo1.mx",
    ],
  },
  {
    version: "1.32.3",
    alcance: "mexico",
    fecha: "2026-12-12",
    titulo: "CURP temporales del sistema anterior",
    cambios: [
      "Ya se pueden editar y guardar los pacientes que traen una CURP temporal (TEMPO), con un aviso para capturar la real",
      "En pacientes nuevos no se aceptan CURP temporales: se escribe la real o se deja vacía",
    ],
  },
  {
    version: "1.32.2",
    alcance: "mexico",
    fecha: "2026-12-12",
    titulo: "Importación del sistema anterior con el estatus real de cada paciente",
    cambios: [
      "Los pacientes se importan como activos, de baja o inactivos, igual que en el sistema anterior",
      "Los registros marcados como duplicados ya no cuentan como pacientes y sus datos pasan al registro vigente",
      "Si dos pacientes activos comparten CURP, se conservan los dos y el segundo queda sin CURP",
    ],
  },
  {
    version: "1.32.1",
    alcance: "global",
    fecha: "2026-12-09",
    titulo: "Nieve navideña también en el inicio de sesión",
    cambios: [
      "La nevada de temporada ahora también aparece en el inicio de sesión de México y de Honduras",
    ],
  },
  {
    version: "1.32.0",
    alcance: "mexico",
    fecha: "2026-12-09",
    titulo: "Importar la «Nota de evolución CE» del Instituto Zubirán",
    cambios: [
      "En Nuevo paciente, el PDF «Nota de evolución CE» llena nombre, sexo, fecha de nacimiento, CURP, teléfono, estado, tipo de diabetes y antecedentes",
      "En la consulta, el mismo PDF llena peso, talla, presión, cintura, cadera, laboratorio más reciente y tratamiento",
      "El resto de la nota (alergias, complicaciones, plan, datos de la microinfusora) se muestra aparte para consulta",
    ],
  },
  {
    version: "1.31.2",
    alcance: "global",
    fecha: "2026-12-09",
    titulo: "Nieve navideña también en la portada",
    cambios: [
      "La nevada de temporada ahora también se ve en la portada principal de Evolución Metabólica",
    ],
  },
  {
    version: "1.31.1",
    alcance: "global",
    fecha: "2026-12-09",
    titulo: "Copos de nieve grandes en la página web",
    cambios: [
      "La nevada ahora incluye copos grandes en forma de cristal que caen despacio",
      "Dan efecto de profundidad sin tapar el contenido de la página",
    ],
  },
  {
    version: "1.31.0",
    alcance: "global",
    fecha: "2026-12-09",
    titulo: "Nieve navideña en la página web",
    cambios: [
      "La página principal estrena una suave nevada de temporada",
      "Se muestra solo del 1 de diciembre al 6 de enero y no estorba al navegar",
      "Se desactiva sola si el dispositivo tiene activada la opción de reducir movimiento",
    ],
  },
  {
    version: "1.30.5",
    alcance: "global",
    fecha: "2026-12-03",
    titulo: "Presentación del equipo más fácil de leer",
    cambios: [
      "Las presentaciones de Nuestro equipo se muestran en párrafos separados y con más espacio",
      "Las tarjetas del equipo son un poco más anchas para que el texto no se vea apretado",
      "En el editor de la página web, cada salto de línea en la presentación crea un párrafo nuevo",
    ],
  },
  {
    version: "1.30.4",
    alcance: "mexico",
    fecha: "2026-12-03",
    titulo: "Semblanza de la Dra. Paloma Almeda en la página web",
    cambios: [
      "La Dra. Paloma Almeda Valdés ya tiene su cargo y su semblanza en Nuestro equipo",
      "Se corrigió su apellido en la página web y en el inicio de sesión",
    ],
  },
  {
    version: "1.30.3",
    alcance: "mexico",
    fecha: "2026-12-02",
    titulo: "Semblanza de la Dra. Faradji en la página web",
    cambios: [
      "La presentación de la Dra. Raquel Faradji en Nuestro equipo tiene una redacción más profesional",
    ],
  },
  {
    version: "1.30.2",
    alcance: "global",
    fecha: "2026-12-01",
    titulo: "Carrusel de la página web adaptado a celular y tablet",
    cambios: [
      "El carrusel de la portada se ve bien en celular y tablet, también en vertical",
      "Los videos del carrusel cubren todo el recuadro en cualquier pantalla",
      "Se puede deslizar con el dedo para cambiar de imagen",
    ],
  },
  {
    version: "1.30.1",
    alcance: "global",
    fecha: "2026-12-01",
    titulo: "Corrección de imágenes del carrusel",
    cambios: [
      "Las imágenes subidas al carrusel de la página web ya se ven en el editor y en la portada",
    ],
  },
  {
    version: "1.30.0",
    alcance: "global",
    fecha: "2026-11-30",
    titulo: "Carrusel de imágenes y videos en la página web",
    cambios: [
      "La portada de la página web puede mostrar un carrusel de imágenes y videos en el mismo lugar, con puntos y flechas para cambiar",
      "La portada actual sigue siendo la principal; lo que agregues aparece después",
      "Los videos se agregan con su enlace (YouTube, Vimeo o archivo mp4)",
      "Nuevo módulo Página web para el administrador de cada país (Honduras y RENACED); el Super Admin también puede editar la de cualquier país desde Páginas Web",
    ],
  },
  {
    version: "1.29.1",
    alcance: "mexico",
    fecha: "2026-11-30",
    titulo: "Equipo en la página web de RENACED",
    cambios: [
      "En Sobre nosotros aparecen la Dra. Raquel Faradji y la Dra. Paloma Almendares dentro de Nuestro equipo",
      "Se agregó la trayectoria de la Dra. Faradji",
    ],
  },
  {
    version: "1.29.0",
    alcance: "mexico",
    fecha: "2026-11-28",
    titulo: "Lugar de atención al registrar el paciente",
    cambios: [
      "Nueva sección Lugar de Atención: seguro médico, unidad médica (clínica) y médico tratante o supervisor",
      "El médico tratante se elige entre los médicos de la clínica; si no eliges uno, se usa el médico vinculado a tu usuario",
      "El médico tratante aparece en la ficha del paciente",
    ],
  },
  {
    version: "1.28.0",
    alcance: "mexico",
    fecha: "2026-11-28",
    titulo: "Edema macular y nombres de pacientes en mayúsculas",
    cambios: [
      "Nombre y apellidos del paciente se escriben y se guardan siempre en MAYÚSCULAS, como el resto de la base",
      "Se corrigieron los nombres existentes que estaban en minúsculas o con espacios de más",
      "Junto a la retinopatía ahora se registra si hay edema macular (Sí / No)",
      "Está en la consulta, en la ficha del paciente y en el historial de consultas",
    ],
  },
  {
    version: "1.27.1",
    alcance: "mexico",
    fecha: "2026-11-28",
    titulo: "Comorbilidades con las mismas opciones del sistema anterior",
    cambios: [
      "Los tipos de retinopatía, nefropatía, neuropatía, vasculopatía, enfermedad cardiovascular y pie diabético son los del sistema anterior",
      "Si la neuropatía es autonómica, se elige además el tipo (disfunción eréctil, gastroparesis, hipotensión arterial)",
      "La ficha del paciente muestra el tipo de las seis complicaciones",
    ],
  },
  {
    version: "1.27.0",
    alcance: "mexico",
    fecha: "2026-11-28",
    titulo: "Dosis total de insulina en tratamiento y diagnóstico",
    cambios: [
      "Tratamiento y Diagnóstico: captura total basal y total bolo; el sistema calcula la total diaria y la total por kilo",
      "La dosis por kilo usa el peso de la consulta (o el último registrado)",
      "En \"Nacido por\" se quitó la opción \"Otro\"",
    ],
  },
  {
    version: "1.26.0",
    alcance: "mexico",
    fecha: "2026-11-28",
    titulo: "Roles como el sistema anterior: Consulta nacional y estatal",
    cambios: [
      "Nuevo perfil Consulta estatal: ve solo las clínicas de su estado, en solo lectura",
      "Consulta nacional y estatal ya no ven el nombre ni los datos del paciente: se identifican por folio",
      "La campana de notificaciones muestra solo los pacientes de tu clínica",
      "Los reportes y exportaciones de esos perfiles salen sin datos que identifiquen al paciente",
      "El Super Admin tiene una pestaña Roles en Permisos con lo que ve y puede hacer cada rol",
    ],
  },
  {
    version: "1.25.0",
    alcance: "mexico",
    fecha: "2026-11-28",
    titulo: "Registro de pacientes más completo",
    cambios: [
      "El aviso de privacidad y el consentimiento informado se adjuntan directo en el formulario del paciente; queda como firmado al subir el archivo",
      "Nuevo selector de Clínica / Unidad: la clave del establecimiento se llena sola, ya no se escribe",
      "Junto a la fecha de nacimiento ahora se muestra la edad calculada",
      "Se quitó el campo Años de estudio",
      "Al importar la historia clínica en PDF se detectan mejor el estado y el código postal del domicilio",
      "Al buscar colonia también se puede escribir el municipio",
    ],
  },
  {
    version: "1.24.1",
    alcance: "global",
    fecha: "2026-11-26",
    titulo: "Página principal más clara",
    cambios: [
      "El menú Países ahora aparece al frente y se movió a la derecha, junto a la nueva pestaña Contacto",
      "Se quitó el botón Iniciar sesión del menú superior: se entra eligiendo el país",
      "Nueva sección Sobre el registro: presenta a GLAK, el sistema a la medida y la seguridad de datos por país",
    ],
  },
  {
    version: "1.24.0",
    alcance: "global",
    fecha: "2026-11-26",
    titulo: "Nuevo módulo Páginas Web por país",
    cambios: [
      "El Super Admin puede crear una página web pública para cada país (sobre nosotros, servicios y contacto)",
      "Cada página se puede ver en vista previa y activar o desactivar cuando se quiera",
      "Mientras una página esté inactiva, el país sigue entrando directo al login",
    ],
  },
  {
    version: "1.23.0",
    alcance: "mexico",
    fecha: "2026-11-24",
    titulo: "Permisos más claros y control del botón Importar PDF",
    cambios: [
      "El Super Admin puede habilitar o deshabilitar «Importar PDF» por país y por usuario",
      "Importar BD ahora es exclusivo del Super Admin y ya no se puede asignar a nadie",
      "Nuevo diseño del panel de permisos: módulos agrupados con descripción, búsqueda y filtro de usuarios, aviso de cambios sin guardar y guardado en lote",
    ],
  },
  {
    version: "1.22.0",
    alcance: "mexico",
    fecha: "2026-11-22",
    titulo: "Clínicas y Usuarios solo con permiso del Super Admin",
    cambios: [
      "Los módulos Clínicas y Usuarios ahora los ve únicamente el Super Admin",
      "El Super Admin puede dar o quitar el permiso a cada Administrador desde la edición del usuario; por defecto está apagado",
    ],
  },
  {
    version: "1.21.1",
    alcance: "mexico",
    fecha: "2026-11-22",
    titulo: "Un solo botón para importar PDF",
    cambios: [
      "Los botones de importar historia clínica y nota / receta se unieron en uno: «Importar PDF», que detecta solo el tipo de documento",
    ],
  },
  {
    version: "1.21.0",
    alcance: "mexico",
    fecha: "2026-11-22",
    titulo: "Importar notas de evolución y recetas, y pestaña Documentos",
    cambios: [
      "Nuevo botón «Importar nota / receta (PDF)» en la consulta: llena medidas, laboratorio, tratamiento y patologías desde la nota de evolución o la receta",
      "Las notas y recetas importadas se guardan en la nueva pestaña «Documentos» del paciente, desde donde se abren o eliminan",
      "En esa pestaña también se puede subir cualquier PDF del paciente",
      "Si el PDF trae la fecha de la consulta, la hoja la usa; los datos que RENACED no guarda (impresión diagnóstica, plan, estudios solicitados) se muestran para consultarlos",
    ],
  },
  {
    version: "1.20.4",
    alcance: "honduras",
    fecha: "2026-11-20",
    titulo: "Desactivar usuarios y aviso de país en el inicio de sesión",
    cambios: [
      "Al editar un usuario, el estado ahora es un interruptor claro: Activo o Inactivo",
      "Si una cuenta de otro país intenta entrar por Honduras, se muestra un aviso para elegir el país correcto en lugar de abrir su sesión",
    ],
  },
  {
    version: "1.20.3",
    alcance: "mexico",
    fecha: "2026-11-15",
    titulo: "Nuevo ícono en botones de PDF",
    cambios: [
      "Los botones de importar historia clínica y subir examen estrenan un ícono de escaneo más claro",
    ],
  },
  {
    version: "1.20.2",
    alcance: "mexico",
    fecha: "2026-11-15",
    titulo: "Botones de PDF con aura",
    cambios: [
      "Los botones «Importar historia clínica (PDF)» y «Subir examen (PDF)» ahora tienen un aura con destello que recorre el borde, como el escaneo de reportes MCG",
    ],
  },
  {
    version: "1.20.1",
    alcance: "mexico",
    fecha: "2026-11-15",
    titulo: "Animación al analizar PDFs",
    cambios: [
      "Al importar la historia clínica, subir un examen de laboratorio o un ultrasonido ahora aparece la pantalla «Analizando…» con sus pasos, igual que en los reportes MCG",
    ],
  },
  {
    version: "1.20.0",
    alcance: "mexico",
    fecha: "2026-11-15",
    titulo: "Importar la historia clínica desde el PDF",
    cambios: [
      "Nuevo botón «Importar historia clínica (PDF)» en la consulta: lee el PDF y llena los campos vacíos de Visita, Laboratorio, Tratamiento, Diagnóstico, Antecedentes G.O., Patologías, Estilo de vida y Toxicomanías",
      "En Nuevo paciente (y al editar) se puede crear o completar la ficha con el PDF: nombre, CURP, domicilio, contacto, seguro y tipo de diabetes",
      "No guarda nada solo y no pisa lo ya capturado: revisa y guarda cada apartado como siempre",
      "Muestra los datos del PDF que RENACED no guarda (alergias, cirugías, tipo de sangre, etc.) para consultarlos",
    ],
  },
  {
    version: "1.19.0",
    alcance: "mexico",
    fecha: "2026-11-15",
    titulo: "Exámenes de varios laboratorios y ultrasonidos",
    cambios: [
      "Al subir el PDF de un examen se reconoce el laboratorio solo: INCMNSZ, ABC Santa Fe, Satélite, Quest, Bioderef, Laboratorio Médico Polanco, Chopo y Salud Digna",
      "Además de los campos de siempre, se guardan todos los demás resultados del examen (biometría, química, tiroides, orina) y se consultan con el botón «+N resultados» en Laboratorio",
      "Se corrigió la fecha de muestra de algunos exámenes y se evita confundir la glucosa de orina con la de sangre",
      "Nueva pestaña «Ultrasonidos»: sube el PDF, se leen el estudio, hallazgos y conclusión, y se guarda junto con el PDF",
    ],
  },
  {
    version: "1.18.0",
    alcance: "mexico",
    fecha: "2026-11-15",
    titulo: "Salud de cuentas para el administrador",
    cambios: [
      "Nueva pantalla «Salud de cuentas»: muestra usuarios sin médico vinculado, sin clínica, inactivos, que nunca han entrado y clínicas sin administrador",
      "Desde la lista se puede ir directo a editar el usuario",
    ],
  },
  {
    version: "1.17.0",
    alcance: "mexico",
    fecha: "2026-11-11",
    titulo: "Familiares con diabetes en el diagnóstico",
    cambios: [
      "En Antecedentes DM Tipo 1 y Tipo 2 ahora se marcan los familiares (mamá, papá, hermano, hermana, abuelos, tíos u otro), pudiendo elegir varios",
      "El expediente muestra los familiares seleccionados",
      "Se quitó la pregunta «¿Terapia intensiva?» del diagnóstico",
    ],
  },
  {
    version: "1.16.1",
    alcance: "mexico",
    fecha: "2026-11-11",
    titulo: "Corrección de Antecedentes G.O. y secciones que se cierran al guardar",
    cambios: [
      "Se corrigió el error al guardar los Antecedentes ginecobstétricos",
      "Los embarazos previos se registran en la sección Embarazo",
      "Al guardar Diagnóstico, Comorbilidades, Patologías, Ant. G.O., Embarazo o Reclasificación, la sección se cierra sola",
      "La pestaña Consultas del expediente ahora muestra el historial completo de visitas",
    ],
  },
  {
    version: "1.16.0",
    alcance: "mexico",
    fecha: "2026-11-11",
    titulo: "Nuevo diseño del inicio de sesión de RENACED",
    cambios: [
      "El login de RENACED México estrena un fondo renovado",
      "Aparecen la Dra. Raquel Faradji y la Dra. Paloma Almendares junto al formulario, también en celular y tablet",
    ],
  },
  {
    version: "1.15.4",
    alcance: "honduras",
    fecha: "2026-11-11",
    titulo: "Etiquetas de las doctoras más compactas en celular",
    cambios: [
      "En el login en celular, el nombre de cada doctora ahora ocupa menos espacio y deja ver mejor su foto",
    ],
  },
  {
    version: "1.15.3",
    alcance: "honduras",
    fecha: "2026-11-11",
    titulo: "Inicio de sesión con las doctoras también en celular",
    cambios: [
      "En celular y tablet, las fotos de la Dra. Lesby Espinoza y la Dra. Leonela Membreño ahora se ven debajo del formulario de ingreso",
    ],
  },
  {
    version: "1.15.2",
    alcance: "honduras",
    fecha: "2026-11-11",
    titulo: "Fondo más limpio en el inicio de sesión",
    cambios: [
      "Se quitó la línea que cruzaba las fotos de las doctoras en el login",
      "Nuevo fondo con anillos suaves detrás del formulario",
    ],
  },
  {
    version: "1.15.1",
    alcance: "honduras",
    fecha: "2026-11-11",
    titulo: "Fotos del inicio de sesión mejor integradas",
    cambios: [
      "Las fotos de las doctoras en el login se difuminan en los bordes para que se integren con el fondo",
    ],
  },
  {
    version: "1.15.0",
    alcance: "honduras",
    fecha: "2026-11-11",
    titulo: "Nuevo diseño de la pantalla de inicio de sesión",
    cambios: [
      "El login de SAAPD Honduras estrena un fondo renovado con la curva de glucosa y su rango objetivo",
      "Aparecen la Dra. Lesby Espinoza y la Dra. Leonela Membreño a los lados del formulario",
    ],
  },
  {
    version: "1.14.0",
    alcance: "mexico",
    fecha: "2026-11-11",
    titulo: "Gráficas en los reportes de monitoreo continuo",
    cambios: [
      "Nuevas gráficas en la pestaña Reportes MCG del paciente: tiempo en rango, glucosa promedio con GMI y variabilidad (CV)",
      "Tarjetas que comparan el último reporte con el anterior, con flechas verdes o rojas según mejore o empeore",
      "En Importar MCG, la barra de rangos ahora muestra abajo (rojo), en rango (verde) y arriba (ámbar)",
    ],
  },
  {
    version: "1.13.3",
    alcance: "honduras",
    fecha: "2026-11-02",
    titulo: "La edad del paciente muestra años y meses",
    cambios: [
      "La edad ahora se muestra con años y meses, por ejemplo \"8 años 7 meses\" (y con meses o días en bebés)",
      "Aplica en el encabezado y la información del paciente, el listado y el formulario",
    ],
  },
  {
    version: "1.13.2",
    alcance: "honduras",
    fecha: "2026-11-02",
    titulo: "La edad del paciente se calcula automáticamente",
    cambios: [
      "La edad ya no queda fija: se calcula siempre a partir de la fecha de nacimiento y se actualiza sola cuando el paciente cumple años",
      "Aplica en el listado, el detalle, el mapa, los filtros por edad, el dashboard, los análisis y los reportes",
      "Los pacientes sin fecha de nacimiento conservan la edad registrada",
    ],
  },
  {
    version: "1.13.1",
    alcance: "mexico",
    fecha: "2026-11-01",
    titulo: "Consentimientos: mejor conteo de pendientes",
    cambios: [
      "Los pacientes sin documento firmado ya no aparecen como \"archivo no disponible\": solo se marcan como pendientes los que realmente tienen un documento registrado",
      "El conteo de documentos faltantes en Importar BD ahora es el real",
    ],
  },
  {
    version: "1.13.0",
    alcance: "mexico",
    fecha: "2026-11-01",
    titulo: "Importar consentimientos firmados desde la pantalla",
    cambios: [
      "En Importar BD (Super Admin) hay una nueva sección para subir los PDF de avisos de privacidad y consentimientos del sistema anterior, sin usar la terminal",
      "Muestra cuántos documentos hacen falta, sube solo los necesarios en tandas y avanza con una barra de progreso",
      "Se puede repetir sin problema: continúa con los que falten",
      "Los archivos de RENACED (consentimientos, PDF de monitores y laboratorios, respaldos) ahora se guardan en el volumen del servidor y no se pierden al actualizar la aplicación",
    ],
  },
  {
    version: "1.12.1",
    alcance: "mexico",
    fecha: "2026-11-01",
    titulo: "Nuevo encabezado en el expediente",
    cambios: [
      "El expediente del paciente usa el mismo encabezado en tarjeta que la consulta, con iniciales, tipo de diabetes, sexo, edad, expediente y CURP",
      "Botones \"Volver a pacientes\", \"Consentimientos\" y \"Editar\" con icono y mejor presentación",
      "La edad en el expediente ahora muestra años y meses (o meses/días en bebés)",
    ],
  },
  {
    version: "1.12.0",
    alcance: "mexico",
    fecha: "2026-11-01",
    titulo: "Nuevo encabezado en la consulta",
    cambios: [
      "El encabezado de la consulta es ahora una tarjeta con las iniciales del paciente, su tipo de diabetes, sexo, edad y expediente",
      "Botones \"Volver a consultas\" y \"Ver expediente\" más claros y fáciles de pulsar",
      "La edad se muestra con años y meses (y con meses o días en bebés), por ejemplo \"3 años 4 meses\" o \"2 días\"",
    ],
  },
  {
    version: "1.11.0",
    alcance: "global",
    fecha: "2026-11-01",
    titulo: "Zona horaria por país y por clínica",
    cambios: [
      "Cada país usa su propia zona horaria: el \"hoy\", las horas y las fechas de los reportes ya no dependen del reloj del equipo ni del servidor",
      "En México cada clínica puede tener su zona horaria (centro, sureste, pacífico, Sonora, noroeste, frontera)",
      "El Super Admin elige la zona de cada país al crear o editar el país",
      "Los contadores y filtros de la bitácora y la auditoría usan el día del país",
      "Pacientes (México): ahora se busca también por número de expediente",
      "El Super Admin ve las novedades de todos los países",
    ],
  },
  {
    version: "1.10.0",
    alcance: "mexico",
    fecha: "2026-10-31",
    titulo: "Actualizar la base desde el sistema anterior",
    cambios: [
      "Importar BD ahora tiene el modo \"Actualizar\": recarga los datos de pacientes desde el nuevo archivo del sistema anterior sin tocar usuarios ni clínicas",
      "Barra de progreso con porcentaje, como al copiar archivos: muestra la subida, la carga del archivo y cada paso de la migración",
      "Los pacientes que ya existían conservan su folio RENACED",
    ],
  },
  {
    version: "1.9.0",
    alcance: "mexico",
    fecha: "2026-10-31",
    titulo: "Consentimientos firmados en el expediente",
    cambios: [
      "Nuevo botón \"Consentimientos\" en el expediente del paciente para ver el aviso de privacidad y el consentimiento informado firmados",
      "Se pueden subir o reemplazar los documentos (PDF o imagen) desde la misma ventana",
      "Los documentos solo se abren con sesión iniciada y respetan la clínica del usuario",
    ],
  },
  {
    version: "1.8.2",
    alcance: "mexico",
    fecha: "2026-10-31",
    titulo: "Lectura de triglicéridos en el examen",
    cambios: [
      "Al subir el PDF del examen ahora también se lee el valor de triglicéridos",
    ],
  },
  {
    version: "1.8.1",
    alcance: "mexico",
    fecha: "2026-10-31",
    titulo: "Corrección al registrar pacientes",
    cambios: [
      "Se corrigió el error \"Error al registrar paciente\" al guardar un paciente nuevo",
    ],
  },
  {
    version: "1.8.0",
    alcance: "mexico",
    fecha: "2026-10-31",
    titulo: "Subir examen de laboratorio en PDF",
    cambios: [
      "Nuevo botón \"Subir examen (PDF)\" en Laboratorio, en la consulta y en el expediente: lee el PDF y llena los resultados",
      "Revisas los valores antes de guardar; avisa si el nombre del examen no coincide con el paciente",
      "El PDF queda guardado y se puede abrir con \"Ver PDF\" en la tabla de laboratorio",
      "Laboratorio ahora incluye vitamina D, ácido úrico, anticuerpos, péptido C al azar y más análisis",
    ],
  },
  {
    version: "1.7.1",
    alcance: "global",
    fecha: "2026-10-24",
    titulo: "Avisos más visibles",
    cambios: [
      "Cuando hay una novedad nueva, el botón ✨ de la barra superior late con aros pulsantes ámbar",
      "Cuando hay notificaciones sin leer, la campana 🔔 suena con aros pulsantes rojos y el contador late",
      "Las animaciones se calman al abrir el panel y respetan la opción de \"reducir movimiento\" del dispositivo",
    ],
  },
  {
    version: "1.7.0",
    alcance: "global",
    fecha: "2026-10-24",
    titulo: "Tarjetas de país en la página principal",
    cambios: [
      "Las tarjetas de cada país en la página principal ahora son botones: un clic lleva directo al inicio de sesión de ese país",
      "Cada tarjeta muestra \"Iniciar sesión →\" para que se vea que se puede tocar",
    ],
  },
  {
    version: "1.6.0",
    alcance: "global",
    fecha: "2026-10-24",
    titulo: "Nuevo menú de usuario",
    cambios: [
      "Menú de usuario rediseñado: avatar redondo con tus iniciales, tu nombre, tu rol y opciones con íconos",
      "Nueva opción \"Mi perfil\" con tus datos (usuario, rol, país, clínica y médico vinculado)",
      "Nueva opción \"Ayuda y soporte\" con consejos para instalar y actualizar la app",
      "\"Cerrar sesión\" ahora se destaca en rojo",
    ],
  },
  {
    version: "1.5.2",
    alcance: "global",
    fecha: "2026-10-24",
    titulo: "Mejoras de pantalla en el celular",
    cambios: [
      "Corregido: en el celular la barra superior ya cabe completa y la pantalla no se corre ni se corta hacia un lado",
      "Las gráficas del dashboard de RENACED se acomodan en una sola columna en pantallas pequeñas",
      "La barra fija de la consulta se mantiene arriba al desplazarse en el celular",
    ],
  },
  {
    version: "1.5.1",
    alcance: "global",
    fecha: "2026-10-24",
    titulo: "Corrección de la app en iPhone",
    cambios: [
      "Corregido: en iPhone la barra de estado (hora y batería) ya no tapa el encabezado de la app instalada",
    ],
  },
  {
    version: "1.5.0",
    alcance: "mexico",
    fecha: "2026-10-24",
    titulo: "Consultas firmadas por el médico",
    cambios: [
      "Cada usuario puede vincularse a su médico (desde Usuarios → Médico vinculado)",
      "Las consultas quedan registradas a nombre del médico del usuario que las captura, y se ve en la hoja de consulta y en el historial",
      "Si el usuario no tiene médico vinculado, la hoja lo avisa antes de guardar",
    ],
  },
  {
    version: "1.4.0",
    alcance: "global",
    fecha: "2026-10-24",
    titulo: "Instala la app y actualízala con un clic",
    cambios: [
      "Ahora se puede instalar como app desde el login de cada país (botón \"Instalar como app\") y queda anclada en el inicio del celular o del escritorio",
      "En iPhone el botón muestra los pasos para agregarla a la pantalla de inicio desde Safari",
      "Cuando hay una versión nueva aparece el aviso \"Hay una nueva versión\"; con un clic en \"Actualizar ahora\" se instala y se ven los cambios al momento",
      "La app abre aunque falle la conexión (con la última versión guardada)",
    ],
  },
  {
    version: "1.3.0",
    alcance: "mexico",
    fecha: "2026-10-24",
    titulo: "Consulta en una sola hoja, sin pestañas",
    cambios: [
      "Toda la consulta se captura en una sola pantalla con apartados que se abren al hacer clic, ordenados en tres grupos: Consulta de hoy, Ficha del paciente y Casos especiales",
      "Consulta de hoy: Visita, Laboratorio, Tratamiento, Complicaciones, Educación, Estilo de vida, Toxicomanías y Eventos agudos se guardan con la fecha de la consulta, con un solo botón",
      "Ficha del paciente: Diagnóstico, Comorbilidades, Patologías y Antecedentes ginecobstétricos (solo mujeres) conservan sus propias fechas",
      "Casos especiales: Embarazo (solo mujeres) y Reclasificación del tipo de diabetes",
      "Franja de resumen al abrir la consulta: tipo de diabetes, evolución, patologías, última HbA1c, tratamiento y última consulta",
      "En la primera consulta (sin diagnóstico) la Ficha del paciente aparece primero y con el Diagnóstico abierto; en seguimientos se abre primero la consulta de hoy",
      "El historial ahora también muestra Estilo de vida, Toxicomanías y Eventos agudos",
      "Corregido: Patologías, Eventos, Embarazo y Reclasificación ya guardan correctamente en la base de datos",
    ],
  },
  {
    version: "1.2.1",
    alcance: "global",
    fecha: "2026-10-24",
    titulo: "Novedades en panel lateral y corrección en Honduras",
    cambios: [
      "Las novedades ahora se abren en un panel que se desliza desde la derecha",
      "Cada país ve solo las novedades de su país y las generales de toda la aplicación",
      "Corregido: la pantalla de Honduras se quedaba en blanco al entrar",
    ],
  },
  {
    version: "1.2.0",
    alcance: "mexico",
    fecha: "2026-10-24",
    titulo: "Hoja de consulta única e importación de reportes de monitores en RENACED",
    cambios: [
      "Ahora se pueden importar reportes PDF de Dexcom Clarity, Medtronic CareLink, Tandem y Tidepool, además de FreeStyle Libre",
      "El sistema reconoce solo el tipo de reporte; si no lo detecta, se puede elegir manualmente",
      "Nueva pestaña \"Reportes MCG\" en el paciente con el historial, la clasificación y el enlace al PDF original",
      "Se guardan también datos propios de cada monitor, como la insulina diaria de bombas Tandem y Medtronic",
      "\"Escanear PDF\" ahora se llama \"Importar MCG\", con un diseño renovado, animación de análisis y resumen visual de los rangos",
      "Consultas: ahora la consulta es una sola hoja con secciones que se abren al hacer clic (Visita, Laboratorio, Tratamiento, Complicaciones y Educación)",
      "La fecha de la consulta se captura una sola vez; solo se guarda lo que se llene",
      "Visita con más medidas: estatura en cm, ICA, ICC, músculo, grasa (kg y %), grasa visceral y perímetro cefálico; IMC, ICA e ICC se calculan solos",
      "Nuevo historial de consultas: línea de tiempo por fecha con visita, laboratorio, tratamiento, complicaciones y educación, incluyendo los datos del sistema anterior",
      "Corregido: los PDFs con acentos en el nombre ya se guardan con un nombre válido",
    ],
  },
  {
    version: "1.1.0",
    alcance: "global",
    fecha: "2026-10-24",
    titulo: "Notificaciones, novedades y migración de base de datos",
    cambios: [
      "Nueva campana de notificaciones: pacientes en alto riesgo, escaneos recientes y avisos del Super Admin",
      "Nuevo botón de novedades con el historial de cambios del sistema",
      "El Super Admin puede importar la base del sistema anterior (renaced1.sql) desde Importar BD",
    ],
  },
  {
    version: "1.0.0",
    alcance: "mexico",
    fecha: "2026-07-24",
    titulo: "Versión inicial de RENACED México",
    cambios: [
      "Registro de pacientes, consultas, laboratorio, tratamiento y evaluación",
      "Escaneo de reportes PDF de monitoreo continuo de glucosa",
      "Dashboard, reportes y mapa de pacientes",
    ],
  },
];

/** Novedades visibles para un país: las globales + las de ese país. "todos" (Super Admin) ve todas. */
export const novedadesDe = (alcance) =>
  alcance === "todos"
    ? NOVEDADES
    : NOVEDADES.filter((n) => n.alcance === "global" || n.alcance === alcance);

/** Versión de la aplicación: es una sola para todos los países (la de la entrada más reciente). */
export const VERSION = NOVEDADES[0].version;
