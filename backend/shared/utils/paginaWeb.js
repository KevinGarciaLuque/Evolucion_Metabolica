// Utilidades de las Páginas Web por país (landing pública previa al login).
// Ruta pública: /<pais>/<sistema>   p. ej. /mexico/renaced, /honduras/saapd

export function slugPais(nombre = "") {
  return String(nombre)
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

// Honduras usa SAAPD (login /login); el resto usa RENACED (login /renaced/login).
export function sistemaDe(codigo) {
  return codigo === "hn" ? "saapd" : "renaced";
}
export function loginDe(codigo) {
  return codigo === "hn" ? "/login" : "/renaced/login";
}
export function rutaPagina(tenant) {
  return `/${slugPais(tenant.nombre)}/${sistemaDe(tenant.codigo)}`;
}

import { readFileSync } from "node:fs";

// Publicaciones de RENACED México (lista entregada por la Dra. Faradji).
const PUBLICACIONES_RENACED = JSON.parse(
  readFileSync(new URL("../data/publicacionesRenaced.json", import.meta.url), "utf8")
);

// Contenido inicial (plantilla) de una página nueva. Luego se edita desde "Mi página web".
// Esquema: titulo, siglas (nombre corto del menú), eslogan, color, sobre_nosotros, historia, hitos[{anio,texto}],
// equipo[{nombre,cargo,bio,foto}], proyectos[{titulo,texto,estado,fecha}],
// publicaciones[{tipo:articulo|congreso|libro,cita,anio,enlace,pubmed,titulo,revista,resumen}], servicios[{titulo,texto}], talleres[{titulo,texto,fecha,lugar}], contacto{correo,telefono,whatsapp,direccion}.
// Semblanza de la Dra. Faradji (RENACED México). Si una página guardada aún tiene el texto
// anterior (BIO_RAQUEL_PREVIA), `fusionar` lo cambia solo por este.
const BIO_RAQUEL = {
  cargo: "Endocrinóloga · 30 años de trayectoria profesional",
  bio: "Médica endocrinóloga con tres décadas dedicadas a la atención y la investigación en diabetes.\n\nSe especializó en Endocrinología, Metabolismo y Diabetes en el Joslin Diabetes Center de la Universidad de Harvard y fue subdirectora del Programa Clínico de Trasplante de Islotes Pancreáticos en el Diabetes Research Institute de la Universidad de Miami.\n\nEs fundadora de Clínica EnDi y expresidenta de la Sociedad Mexicana de Nutrición y Endocrinología.",
};
// Semblanza de la Dra. Paloma Almeda Valdés (RENACED México). Las páginas guardadas con el
// nombre anterior ("Dra. Paloma Almendares") o con cargo/bio vacíos se completan solas en `fusionar`.
const BIO_PALOMA = {
  nombre: "Dra. Paloma Almeda Valdés",
  nombre_previo: "Dra. Paloma Almendares",
  cargo: "Endocrinóloga e investigadora · SNI nivel III",
  bio: "Médica por el Tecnológico de Monterrey, con especialidad en Medicina Interna en la Fundación Clínica Médica Sur y subespecialidad en Endocrinología, además del curso de alta especialidad en Diabetes y Metabolismo, en el Instituto Nacional de Ciencias Médicas y Nutrición Salvador Zubirán.\n\nObtuvo la Maestría y el Doctorado en Ciencias Médicas por la UNAM y realizó una estancia postdoctoral en la Universidad de Washington en St. Louis, Missouri.\n\nEs médica especialista e investigadora del Instituto Nacional de Ciencias Médicas y Nutrición Salvador Zubirán, miembro del Sistema Nacional de Investigadores (nivel III) y de la Academia Nacional de Medicina de México.",
};
const BIO_RAQUEL_PREVIA = {
  cargo: "Endocrinóloga · 30 años de experiencia profesional",
  bio: "Especialidad en Endocrinología, Metabolismo y Diabetes en la Clínica Joslin / Universidad de Harvard.",
};

export function plantillaContenido(tenant) {
  const sis = sistemaDe(tenant.codigo) === "saapd" ? "SAAPD" : "RENACED";
  const base = {
    titulo: `${sis} ${tenant.nombre}`,
    siglas: sis,
    eslogan: "Seguimiento clínico para cuidar mejor a cada paciente",
    color: "#0b3a6b",
    sobre_nosotros: `${sis} es la plataforma de ${tenant.nombre} para el registro y seguimiento clínico de pacientes. Reúne la información médica en un solo lugar, de forma segura y disponible para los equipos de salud.`,
    historia: "",
    hitos: [],
    carrusel: [],
    equipo: tenant.codigo === "mx" ? [
      { nombre: "Dra. Raquel Noemí Faradji Hazán", cargo: BIO_RAQUEL.cargo, bio: BIO_RAQUEL.bio, foto: "raquel" },
      { nombre: BIO_PALOMA.nombre, cargo: BIO_PALOMA.cargo, bio: BIO_PALOMA.bio, foto: "paloma" },
    ] : [],
    proyectos: [],
    publicaciones: tenant.codigo === "mx" ? PUBLICACIONES_RENACED : [],
    servicios: [
      { titulo: "Expediente clínico", texto: "Historia clínica, consultas y recetas en un solo expediente." },
      { titulo: "Seguimiento", texto: "Control de la evolución de cada paciente a lo largo del tiempo." },
      { titulo: "Reportes", texto: "Indicadores y reportes para la toma de decisiones." },
    ],
    talleres: [],
    contacto: { correo: "", telefono: "", direccion: "", whatsapp: "" },
  };
  if (tenant.codigo !== "hn") return base;
  return {
    ...base,
    titulo: "SAAPD Honduras",
    siglas: "SAAPD",
    eslogan: "Sistema Automatizado para Atención de Pacientes con Diabetes",
    sobre_nosotros: "SAAPD es el Sistema Automatizado para Atención de Pacientes con Diabetes de Honduras. Somos un equipo médico dedicado al cuidado integral de niñas, niños, adolescentes y adultos con diabetes en Honduras. Combinamos la experiencia clínica con el monitoreo continuo de glucosa y herramientas digitales para acompañar a cada paciente y a su familia.",
    historia: "SAAPD nace de la necesidad de dar un seguimiento más cercano y ordenado a las personas con diabetes en Honduras. Lo que comenzó como un esfuerzo clínico se convirtió en un sistema propio que hoy forma parte del Registro Latinoamericano de Diabetes, junto a otros países de la región.",
    hitos: [
      { anio: "", texto: "Nacimiento del programa de seguimiento clínico en Honduras." },
      { anio: "", texto: "Incorporación del monitoreo continuo de glucosa a la consulta." },
      { anio: "", texto: "Honduras se une al Registro Latinoamericano de Diabetes." },
    ],
    equipo: [
      { nombre: "Dra. Lesby Espinoza", cargo: "Endocrinóloga Pediatra", bio: "Parte del equipo médico de SAAPD Honduras.", foto: "lesby" },
      { nombre: "Dra. Leonela Membreño", cargo: "Pediatra", bio: "Parte del equipo médico de SAAPD Honduras.", foto: "leonela" },
    ],
    proyectos: [
      { titulo: "Registro Latinoamericano de Diabetes", texto: "Honduras participa con datos clínicos agregados para impulsar la investigación regional en diabetes.", estado: "en_curso", fecha: "" },
      { titulo: "Próximos proyectos", texto: "Estamos preparando nuevas iniciativas de investigación y educación. Pronto las anunciaremos aquí.", estado: "proximo", fecha: "" },
    ],
    servicios: [
      { titulo: "Atención integral de la diabetes", texto: "Consulta médica con seguimiento personalizado para cada paciente y su familia." },
      { titulo: "Monitoreo continuo de glucosa", texto: "Interpretación de reportes de MCG para ajustar el tratamiento con datos reales." },
      { titulo: "Educación en diabetes", texto: "Orientación práctica para pacientes y cuidadores sobre el manejo del día a día." },
      { titulo: "Investigación clínica", texto: "Participación en estudios y en el registro regional para avanzar en el conocimiento." },
    ],
  };
}

// Completa con la plantilla las secciones que una página creada antes todavía no tiene.
// Textos anteriores de la plantilla de Honduras: si la página aún los tiene, se actualizan solos.
const PREVIOS_HN = {
  titulo: ["Evolución Metabólica Honduras"],
  eslogan: ["Ciencia, cercanía y tecnología al servicio de las personas con diabetes"],
  sobre_nosotros: ["Somos un equipo médico dedicado"],
  historia: ["Evolución Metabólica nace de la necesidad"],
};

// La semblanza guardada es la misma de la plantilla pero en un solo bloque (sin párrafos).
const sinEspacios = (t) => String(t || "").replace(/\s+/g, " ").trim();
const enUnBloque = (guardada, nueva) => guardada !== nueva && sinEspacios(guardada) === sinEspacios(nueva);

export function fusionar(plantilla, contenido) {
  const c = { ...(contenido || {}) };
  if (plantilla.siglas === "SAAPD" && plantilla.titulo === "SAAPD Honduras") {
    for (const [k, previos] of Object.entries(PREVIOS_HN)) {
      if (typeof c[k] === "string" && previos.some((x) => c[k].startsWith(x))) c[k] = plantilla[k];
    }
    if (Array.isArray(c.equipo)) {
      const NUEVOS = { lesby: ["Dra. Lesby Espinoza", "Endocrinóloga Pediatra"], leonela: ["Dra. Leonela Membreño", "Pediatra"] };
      const VIEJO = { lesby: "Dra. Lesby", leonela: "Dra. Leonela" };
      c.equipo = c.equipo.map((m) => {
        const n = { ...m };
        if (n.bio === "Parte del equipo médico de Evolución Metabólica Honduras.") n.bio = "Parte del equipo médico de SAAPD Honduras.";
        const nuevo = NUEVOS[n.foto];
        if (nuevo && n.nombre === VIEJO[n.foto]) n.nombre = nuevo[0];
        if (nuevo && n.cargo === "Médica del equipo") n.cargo = nuevo[1];
        return n;
      });
    }
  }
  if (plantilla.siglas === "RENACED" && Array.isArray(c.equipo)) {
    c.equipo = c.equipo.map((m) => {
      if (m?.foto === "paloma") {
        const n = { ...m };
        if (n.nombre === BIO_PALOMA.nombre_previo) n.nombre = BIO_PALOMA.nombre;
        if (!n.cargo) n.cargo = BIO_PALOMA.cargo;
        if (!n.bio || enUnBloque(n.bio, BIO_PALOMA.bio)) n.bio = BIO_PALOMA.bio;
        return n;
      }
      if (m?.foto !== "raquel") return m;
      const n = { ...m };
      if (n.cargo === BIO_RAQUEL_PREVIA.cargo) n.cargo = BIO_RAQUEL.cargo;
      if (typeof n.bio === "string" && n.bio.startsWith(BIO_RAQUEL_PREVIA.bio)) n.bio = BIO_RAQUEL.bio;
      if (enUnBloque(n.bio, BIO_RAQUEL.bio)) n.bio = BIO_RAQUEL.bio;
      return n;
    });
  }
  for (const k of Object.keys(plantilla)) if (c[k] === undefined) c[k] = plantilla[k];
  // Páginas ya creadas con el equipo vacío: se llenan con el de la plantilla (p. ej. México).
  if (Array.isArray(c.equipo) && !c.equipo.length && plantilla.equipo?.length) c.equipo = plantilla.equipo;
  return c;
}

const txt = (v, max) => String(v ?? "").trim().slice(0, max);
const lista = (v, max, f) => (Array.isArray(v) ? v.slice(0, max).map(f) : []);
// Valida y recorta lo que envía el editor (nunca se guarda tal cual llega).
export function limpiarContenido(c = {}) {
  return {
    titulo: txt(c.titulo, 120),
    siglas: txt(c.siglas, 30),
    eslogan: txt(c.eslogan, 200),
    color: /^#[0-9a-fA-F]{6}$/.test(c.color) ? c.color : "#0b3a6b",
    sobre_nosotros: txt(c.sobre_nosotros, 2000),
    historia: txt(c.historia, 4000),
    // Carrusel de la portada: imágenes (subidas /uploads/pagina_web/… o https) y videos (enlace https:
    // YouTube, Vimeo o un archivo .mp4/.webm). Cada elemento trae `imagen` o `video`.
    carrusel: lista(c.carrusel, 12, (i) => ({ imagen: txt(i?.imagen, 300), video: txt(i?.video, 400) }))
      .map((i) => (/^https:\/\//.test(i.video) ? { video: i.video } : /^(https?:\/\/|\/uploads\/pagina_web\/)/.test(i.imagen) ? { imagen: i.imagen } : null))
      .filter(Boolean),
    hitos: lista(c.hitos, 20, (h) => ({ anio: txt(h?.anio, 10), texto: txt(h?.texto, 300) })),
    equipo: lista(c.equipo, 20, (m) => ({ nombre: txt(m?.nombre, 100), cargo: txt(m?.cargo, 100), bio: txt(m?.bio, 800), foto: txt(m?.foto, 300) })),
    proyectos: lista(c.proyectos, 30, (p) => ({
      titulo: txt(p?.titulo, 150), texto: txt(p?.texto, 1200), fecha: txt(p?.fecha, 40),
      estado: ["en_curso", "proximo", "finalizado"].includes(p?.estado) ? p.estado : "en_curso",
    })),
    publicaciones: lista(c.publicaciones, 150, (x) => ({
      tipo: ["articulo", "congreso", "libro"].includes(x?.tipo) ? x.tipo : "articulo",
      cita: txt(x?.cita, 1500), anio: txt(x?.anio, 4),
      titulo: txt(x?.titulo, 300), revista: txt(x?.revista, 200), resumen: txt(x?.resumen, 1500),
      enlace: /^https?:\/\//.test(x?.enlace || "") ? txt(x.enlace, 300) : "",
      pubmed: /^https?:\/\//.test(x?.pubmed || "") ? txt(x.pubmed, 300) : "",
    })),
    servicios: lista(c.servicios, 20, (s) => ({ titulo: txt(s?.titulo, 100), texto: txt(s?.texto, 500) })),
    talleres: lista(c.talleres, 30, (t) => ({ titulo: txt(t?.titulo, 150), texto: txt(t?.texto, 800), fecha: txt(t?.fecha, 40), lugar: txt(t?.lugar, 150) })),
    contacto: {
      correo: txt(c.contacto?.correo, 120), telefono: txt(c.contacto?.telefono, 40),
      whatsapp: txt(c.contacto?.whatsapp, 40), direccion: txt(c.contacto?.direccion, 250),
    },
  };
}
