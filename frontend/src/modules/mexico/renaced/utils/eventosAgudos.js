// Cuestionario de eventos agudos, con los mismos datos que el sistema anterior.

export const AGUDOS_INIT = {
  hipo_leve: "", eventos_semana: "", hipo_nivel1: "", hipo_nivel2: "", hipo_inadvertida: "",
  hipo_severa: "", severa_fecha: "", severa_causa: "", convulsiones: "", coma: "", perdida_conocimiento: "",
  glucagon_disp: "", glucagon_uso: "", glucagon_fecha: "",
  cetoacidosis: "", ceto_fecha: "", ceto_causa: "",
  hospitalizacion: "", hosp_fecha: "", hosp_dias: "", hosp_causa: "",
};

// Respuestas Sí / No que se guardan aunque sean "No"
export const PREGUNTAS = [
  ["hipo_leve", "Hipoglucemia leve a moderada"],
  ["hipo_nivel1", "Hipoglucemia 54–70 mg/dL"],
  ["hipo_nivel2", "Hipoglucemia menor de 54 mg/dL"],
  ["hipo_inadvertida", "Hipoglucemia inadvertida"],
  ["hipo_severa", "Hipoglucemia severa"],
  ["glucagon_disp", "Glucagón disponible"],
  ["glucagon_uso", "Usó glucagón en el último año"],
  ["cetoacidosis", "Cetoacidosis diabética"],
  ["hospitalizacion", "Hospitalización"],
];

const NOMBRE_MANIFESTACION = [["convulsiones", "convulsiones"], ["coma", "coma"], ["perdida_conocimiento", "pérdida del conocimiento"]];

/** Del formulario salen las respuestas (cuestionario) y un evento por cada "Sí". */
export function armarEventos(a, fechaConsulta) {
  const eventos = [];
  const evento = (tipo, extra = {}) => eventos.push({ tipo, fecha: fechaConsulta, ...extra });

  if (a.hipo_leve === "SI") evento("HIPOGLUCEMIA_LEVE", { eventos_semana: a.eventos_semana });
  if (a.hipo_nivel1 === "SI") evento("HIPOGLUCEMIA_NIVEL1");
  if (a.hipo_nivel2 === "SI") evento("HIPOGLUCEMIA_NIVEL2");
  if (a.hipo_inadvertida === "SI") evento("HIPOGLUCEMIA_INADVERTIDA");
  if (a.hipo_severa === "SI") {
    evento("HIPOGLUCEMIA_SEVERA", {
      fecha: a.severa_fecha || fechaConsulta, descripcion: a.severa_causa,
      convulsiones: a.convulsiones, coma: a.coma, perdida_conocimiento: a.perdida_conocimiento,
    });
  }
  if (a.glucagon_uso === "SI") evento("USO_GLUCAGON", { fecha: a.glucagon_fecha || fechaConsulta });
  if (a.cetoacidosis === "SI") {
    evento("CETOACIDOSIS", {
      fecha: a.ceto_fecha || fechaConsulta, descripcion: a.ceto_causa, requirio_hospitalizacion: a.hospitalizacion === "SI",
    });
  }
  if (a.hospitalizacion === "SI") {
    evento("HOSPITALIZACION", {
      fecha: a.hosp_fecha || fechaConsulta, descripcion: a.hosp_causa,
      dias_hospitalizacion: a.hosp_dias, requirio_hospitalizacion: true,
    });
  }

  const cuestionario = Object.fromEntries(PREGUNTAS.map(([k]) => [k, a[k]]));
  return { eventos, cuestionario };
}

/** Detalles propios de un evento guardado, para mostrarlos en el historial. */
export function detalleEvento(e) {
  const partes = [];
  if (e.eventos_semana != null) partes.push(`${e.eventos_semana} por semana`);
  const manifestaciones = NOMBRE_MANIFESTACION.filter(([k]) => e[k] === "SI").map(([, n]) => n);
  if (manifestaciones.length) partes.push(`Con ${manifestaciones.join(", ")}`);
  if (e.dias_hospitalizacion != null) partes.push(`${e.dias_hospitalizacion} día(s) hospitalizado`);
  return partes.join(" · ");
}

export const textoRespuesta = (v) => ({ SI: "Sí", NO: "No", SD: "Se desconoce" })[v] || "";
