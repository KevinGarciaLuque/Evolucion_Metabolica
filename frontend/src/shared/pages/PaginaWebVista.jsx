// Plantilla visual única de la página web de un país. Recibe el contenido (JSON) y lo dibuja:
// portada, sobre nosotros (historia + equipo), proyectos, servicios, talleres y contacto.
// Estilo de vidrio sobre fondo genómico, igual que la página principal.
import { useEffect, useMemo, useRef, useState } from "react";
import { ES_DOMINIO_RENACED_MX, URL_PLATAFORMA } from "../utils/dominios";
import { FiMenu, FiX, FiMapPin, FiCalendar, FiArrowLeft, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import FlagIcon from "../components/FlagIcon";
import logoRenaced from "../../assets/RENACED1.png";
import fondoGrande from "../../assets/moleculas-fondo.jpg";
import fondoMovil from "../../assets/moleculas-fondo-movil.jpg";
import fondoHn from "../../assets/moleculas-fondo-honduras.jpg";
import fondoHnMovil from "../../assets/moleculas-fondo-honduras-movil.jpg";
import { urlFoto } from "./fotosPagina";
import "./PaginaWebVista.css";

// Logo propio de cada sistema (si no hay, se usa la bandera + título).
const LOGOS = { renaced: logoRenaced };

const ESTADOS = [
  ["todos", "Todos"], ["en_curso", "En curso"], ["proximo", "Próximos"], ["finalizado", "Finalizados"],
];
const ETIQUETA = { en_curso: "En curso", proximo: "Próximo", finalizado: "Finalizado" };

const TIPOS = [["todos", "Todas"], ["articulo", "Artículos"], ["congreso", "Congresos y posters"], ["libro", "Libros"]];
const TIPO_ETIQUETA = { articulo: "Artículo", congreso: "Congreso", libro: "Libro" };
const POR_PAGINA = 8;

// Fondo propio por país (clave = código del país). Si no hay, se usa el de moléculas azules.
const FONDOS = {
  hn: { grande: fondoHn, movil: fondoHnMovil, pos: "30% center", veil: "izq" },
};
const FONDO_BASE = { grande: fondoGrande, movil: fondoMovil, pos: "70% center", veil: "der" };

// Destellos del fondo, generados una sola vez.
const DESTELLOS = (() => {
  let n = 7;
  const rnd = () => ((n = (n * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length: 46 }, (_, i) => ({
    x: rnd() * 100, y: rnd() * 100, t: 2 + rnd() * 4, dl: rnd() * 5,
    z: 2 + rnd() * 3, ambar: i % 5 === 0,
  }));
})();

// Enlace de video → algo que se pueda mostrar de fondo (YouTube, Vimeo o archivo mp4/webm). null si no se reconoce.
export function infoVideo(url = "") {
  const yt = url.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/);
  if (yt) {
    const id = yt[1];
    return { tipo: "youtube", src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&controls=0&loop=1&playlist=${id}&playsinline=1&rel=0&modestbranding=1` };
  }
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return { tipo: "vimeo", src: `https://player.vimeo.com/video/${vm[1]}?autoplay=1&muted=1&loop=1&background=1` };
  if (/^https:\/\/\S+\.(mp4|webm)(\?\S*)?$/i.test(url)) return { tipo: "archivo", src: url };
  return null;
}

const iniciales =(n = "") => n.replace(/^dra?\.?\s+/i, "").trim().slice(0, 1).toUpperCase();

export default function PaginaWebVista({ pagina, onIniciarSesion }) {
  const logo = LOGOS[pagina.sistema];
  const fondo = FONDOS[pagina.codigo] || FONDO_BASE;
  const c = pagina.contenido || {};
  const contacto = c.contacto || {};
  const equipo = c.equipo || [];
  const proyectos = c.proyectos || [];
  const servicios = c.servicios || [];
  const talleres = c.talleres || [];
  const publicaciones = c.publicaciones || [];
  const hitos = (c.hitos || []).filter((h) => h.texto);
  const wa = (contacto.whatsapp || "").replace(/\D/g, "");
  const datosContacto = [
    contacto.correo && { k: "Correo", v: contacto.correo, href: `mailto:${contacto.correo}` },
    contacto.telefono && { k: "Teléfono", v: contacto.telefono, href: `tel:${contacto.telefono.replace(/[^\d+]/g, "")}` },
    wa && { k: "WhatsApp", v: contacto.whatsapp, href: `https://wa.me/${wa}` },
    contacto.direccion && { k: "Dirección", v: contacto.direccion },
  ].filter(Boolean);

  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [filtro, setFiltro] = useState("todos");
  const [tipoPub, setTipoPub] = useState("todos");
  const [verPub, setVerPub] = useState(POR_PAGINA);
  const raiz = useRef(null);
  const toque = useRef(0);

  // Carrusel de la portada: la imagen 0 es la portada de siempre (moléculas); luego van las del carrusel.
  const imgs = useMemo(() => (c.carrusel || []).map((i) => {
    if (i.video) { const v = infoVideo(i.video); return v && { video: v }; }
    const u = urlFoto(i.imagen);
    return u && { src: u };
  }).filter(Boolean), [c.carrusel]);
  const total = imgs.length + 1;
  const [slide, setSlide] = useState(0);
  const [pausa, setPausa] = useState(false);
  useEffect(() => {
    if (imgs.length === 0 || pausa || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Los videos se quedan más tiempo en pantalla que las imágenes.
    const ms = imgs[slide - 1]?.video ? 14000 : 5500;
    const t = setTimeout(() => setSlide((s) => (s + 1) % total), ms);
    return () => clearTimeout(t);
  }, [imgs, slide, pausa, total]);
  useEffect(() => { if (slide >= total) setSlide(0); }, [total, slide]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Aparición suave al hacer scroll (se re-engancha si cambia el contenido).
  useEffect(() => {
    const els = raiz.current?.querySelectorAll("[data-pwr]") || [];
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      els.forEach((e) => e.classList.add("pw-in"));
      return;
    }
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("pw-in"); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [pagina, filtro, tipoPub, verPub]);

  const visibles = useMemo(
    () => (filtro === "todos" ? proyectos : proyectos.filter((p) => p.estado === filtro)),
    [proyectos, filtro]
  );
  const pubs = useMemo(
    () => publicaciones
      .filter((x) => tipoPub === "todos" || x.tipo === tipoPub)
      .sort((a, b) => String(b.anio).localeCompare(String(a.anio))),
    [publicaciones, tipoPub]
  );

  const enlaces = [
    ["#inicio", "Inicio"], ["#sobre-nosotros", "Sobre nosotros"], ["#proyectos", "Proyectos"],
    ...(publicaciones.length ? [["#publicaciones", "Publicaciones"]] : []),
    ["#servicios", "Servicios"], ["#talleres", "Talleres"], ["#contacto", "Contacto"],
  ];

  return (
    <div className="pw" ref={raiz} style={{ "--pw-accent": c.color || "#0b3a6b", scrollBehavior: "smooth" }}>
      <div className="pw__bg" aria-hidden="true">
        <img className="pw__molec" src={fondo.grande} srcSet={`${fondo.movil} 960w, ${fondo.grande} 1920w`} sizes="100vw" alt="" decoding="async" style={{ objectPosition: fondo.pos }} />
        <i className={`pw__veil pw__veil--${fondo.veil}`} />
        {DESTELLOS.map((d, i) => (
          <i key={`s${i}`} className={`pw__spark${d.ambar ? " pw__spark--a" : ""}`}
            style={{ left: `${d.x}%`, top: `${d.y}%`, width: d.z, height: d.z, animationDuration: `${d.t}s`, animationDelay: `${d.dl}s` }} />
        ))}
      </div>

      <header className={`pw-nav${scrolled ? " pw-nav--s" : ""}${menu ? " pw-nav--o" : ""}`}>
        <div className="pw-nav__in">
          <a className="pw-brand" href="#inicio" onClick={() => setMenu(false)}>
            {logo ? <img src={logo} alt={c.titulo} /> : <><FlagIcon codigo={pagina.codigo} size={22} /> {c.siglas || c.titulo}</>}
          </a>
          <nav className="pw-links" aria-label="Principal">
            <a className="pw-volver" href={ES_DOMINIO_RENACED_MX ? URL_PLATAFORMA : "/"}><FiArrowLeft /> Evolución Metabólica</a>
            {enlaces.map(([h, l]) => <a key={h} href={h} onClick={() => setMenu(false)}>{l}</a>)}
          </nav>
          <button className="pw-login" onClick={onIniciarSesion}>Iniciar sesión</button>
          <button className="pw-burger" aria-label={menu ? "Cerrar menú" : "Abrir menú"} onClick={() => setMenu((m) => !m)}>
            {menu ? <FiX /> : <FiMenu />}
          </button>
        </div>
      </header>

      <div id="inicio" className="pw-herowrap" onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)}
        onTouchStart={(e) => { toque.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          const d = e.changedTouches[0].clientX - toque.current;
          if (Math.abs(d) > 50) setSlide((s) => (s + (d < 0 ? 1 : total - 1)) % total);
        }}>
        {imgs.length > 0 && (
          <div className="pw-slides" aria-hidden="true">
            {imgs.map((it, i) => {
              const activa = slide === i + 1;
              if (!it.video) return <div key={i} className={`pw-slide${activa ? " pw-slide--on" : ""}`} style={{ backgroundImage: `url(${it.src})` }} />;
              // El video solo se carga mientras su turno está activo (así no suena ni gasta datos de más).
              return (
                <div key={i} className={`pw-slide${activa ? " pw-slide--on" : ""}`}>
                  {activa && (it.video.tipo === "archivo"
                    ? <video src={it.video.src} autoPlay muted loop playsInline />
                    : <iframe src={it.video.src} title={`Video ${i + 1}`} allow="autoplay; encrypted-media; picture-in-picture" tabIndex={-1} />)}
                </div>
              );
            })}
            <i className={`pw-slides__veil${slide === 0 ? " pw-slides__veil--off" : ""}`} />
          </div>
        )}
        <section className="pw-hero pw-hero--solo">
          <div>
            {logo && <div className="pw-logo-hero"><img src={logo} alt={c.titulo} /></div>}
            <span className="pw-eyebrow"><i /> {pagina.pais}</span>
            <h1>{c.titulo}</h1>
            <p>{c.eslogan}</p>
            <div className="pw-cta">
              <button className="pw-login" onClick={onIniciarSesion}>Acceder al sistema</button>
              <a className="pw-btn2" href="#proyectos">Ver proyectos</a>
            </div>
          </div>
        </section>
        {imgs.length > 0 && (
          <div className="pw-dots">
            <button className="pw-arrow" aria-label="Anterior" onClick={() => setSlide((s) => (s - 1 + total) % total)}><FiChevronLeft /></button>
            {Array.from({ length: total }, (_, i) => (
              <button key={i} className={`pw-dot${slide === i ? " pw-dot--on" : ""}`} aria-label={`Imagen ${i + 1}`} onClick={() => setSlide(i)} />
            ))}
            <button className="pw-arrow" aria-label="Siguiente" onClick={() => setSlide((s) => (s + 1) % total)}><FiChevronRight /></button>
          </div>
        )}
      </div>

      <section id="sobre-nosotros" className="pw-sec">
        <div className="pw-head" data-pwr>
          <span className="pw-eyebrow"><i /> Sobre nosotros</span>
          <h2 className="pw-h2">Quiénes <span>somos</span></h2>
          <p className="pw-lead">{c.sobre_nosotros}</p>
        </div>

        {(c.historia || hitos.length > 0) && (
          <div className="pw-about">
            <div className="pw-glass pw-card" data-pwr>
              <h3>Nuestra historia</h3>
              <p>{c.historia}</p>
            </div>
            {hitos.length > 0 && (
              <div className="pw-glass pw-card" data-pwr>
                <h3>Nuestro camino</h3>
                <ul className="pw-time">
                  {hitos.map((h, i) => <li key={i}>{h.anio && <b>{h.anio}</b>}{h.texto}</li>)}
                </ul>
              </div>
            )}
          </div>
        )}

        {equipo.length > 0 && (
          <>
            <h3 className="pw-sub" data-pwr>Nuestro equipo</h3>
            <div className="pw-team">
              {equipo.map((m, i) => (
                <article className="pw-glass pw-member" key={i} data-pwr style={{ transitionDelay: `${i * 90}ms` }}>
                  <div className="pw-member__img">
                    {urlFoto(m.foto) ? <img src={urlFoto(m.foto)} alt={m.nombre} /> : <span className="pw-member__ini">{iniciales(m.nombre)}</span>}
                  </div>
                  <div className="pw-member__body">
                    <h4>{m.nombre}</h4>
                    {m.cargo && <div className="pw-member__cargo">{m.cargo}</div>}
                    {m.bio && (
                      <div className="pw-member__bio">
                        {m.bio.split(/\n\s*\n|\n/).map((t) => t.trim()).filter(Boolean).map((t, j) => <p key={j}>{t}</p>)}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      <section id="proyectos" className="pw-sec">
        <div className="pw-head" data-pwr>
          <span className="pw-eyebrow"><i /> Investigación</span>
          <h2 className="pw-h2">Proyectos <span>en marcha y por venir</span></h2>
          <p className="pw-lead">Lo que estamos desarrollando hoy y lo que viene para seguir mejorando la atención de la diabetes.</p>
        </div>
        {proyectos.length > 0 && (
          <div className="pw-chips">
            {ESTADOS.map(([k, l]) => (
              <button key={k} className={`pw-chip${filtro === k ? " pw-chip--on" : ""}`} onClick={() => setFiltro(k)}>{l}</button>
            ))}
          </div>
        )}
        {visibles.length ? (
          <div className="pw-grid">
            {visibles.map((p, i) => (
              <article className="pw-glass pw-item" key={`${filtro}-${i}`} data-pwr style={{ transitionDelay: `${i * 70}ms` }}>
                <span className={`pw-badge pw-badge--${p.estado}`}>{ETIQUETA[p.estado]}</span>
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
                {p.fecha && <div className="pw-meta"><span><FiCalendar /> {p.fecha}</span></div>}
              </article>
            ))}
          </div>
        ) : (
          <div className="pw-glass pw-empty">Próximamente publicaremos nuestros proyectos.</div>
        )}
      </section>

      {publicaciones.length > 0 && (
        <section id="publicaciones" className="pw-sec">
          <div className="pw-head" data-pwr>
            <span className="pw-eyebrow"><i /> Producción científica</span>
            <h2 className="pw-h2">Nuestras <span>publicaciones</span></h2>
            <p className="pw-lead">Artículos en revistas indexadas, presentaciones en congresos y capítulos de libros del equipo.</p>
          </div>
          <div className="pw-chips">
            {TIPOS.map(([k, l]) => (
              <button key={k} className={`pw-chip${tipoPub === k ? " pw-chip--on" : ""}`}
                onClick={() => { setTipoPub(k); setVerPub(POR_PAGINA); }}>{l}</button>
            ))}
          </div>
          <div className="pw-pubs">
            {pubs.slice(0, verPub).map((x, i) => (
              <article className="pw-glass pw-pub" key={`${tipoPub}-${i}`} data-pwr>
                <div className="pw-pub__top">
                  <span className={`pw-badge pw-badge--${x.tipo === "articulo" ? "en_curso" : x.tipo === "libro" ? "finalizado" : "proximo"}`}>{TIPO_ETIQUETA[x.tipo]}</span>
                  {x.anio && <span className="pw-pub__anio">{x.anio}</span>}
                </div>
                {x.titulo ? (
                  <>
                    <h3 className="pw-pub__titulo">{x.titulo}</h3>
                    {x.revista && <div className="pw-pub__rev">{x.revista}</div>}
                    {x.resumen && <p className="pw-pub__resumen">{x.resumen}</p>}
                    <details className="pw-pub__cita"><summary>Ver cita completa</summary><p>{x.cita}</p></details>
                  </>
                ) : <p>{x.cita}</p>}
                {(x.enlace || x.pubmed) && (
                  <div className="pw-pub__links">
                    {x.enlace && <a href={x.enlace} target="_blank" rel="noopener noreferrer">Ver publicación ↗</a>}
                    {x.pubmed && <a href={x.pubmed} target="_blank" rel="noopener noreferrer">PubMed ↗</a>}
                  </div>
                )}
              </article>
            ))}
          </div>
          {pubs.length > verPub && (
            <div style={{ textAlign: "center", marginTop: 24 }}>
              <button className="pw-chip" onClick={() => setVerPub((n) => n + POR_PAGINA)}>
                Ver más ({pubs.length - verPub} restantes)
              </button>
            </div>
          )}
        </section>
      )}

      <section id="servicios" className="pw-sec">
        <div className="pw-head" data-pwr>
          <span className="pw-eyebrow"><i /> Qué hacemos</span>
          <h2 className="pw-h2">Nuestros <span>servicios</span></h2>
        </div>
        {servicios.length ? (
          <div className="pw-grid">
            {servicios.map((s, i) => (
              <article className="pw-glass pw-item" key={i} data-pwr style={{ transitionDelay: `${i * 70}ms` }}>
                <div className="pw-ico">{i + 1}</div>
                <h3>{s.titulo}</h3>
                <p>{s.texto}</p>
              </article>
            ))}
          </div>
        ) : <div className="pw-glass pw-empty">Próximamente publicaremos nuestros servicios.</div>}
      </section>

      <section id="talleres" className="pw-sec">
        <div className="pw-head" data-pwr>
          <span className="pw-eyebrow"><i /> Educación</span>
          <h2 className="pw-h2">Talleres y <span>eventos</span></h2>
          <p className="pw-lead">Espacios para aprender, compartir y acompañarnos entre pacientes, familias y profesionales.</p>
        </div>
        {talleres.length ? (
          <div className="pw-grid">
            {talleres.map((t, i) => (
              <article className="pw-glass pw-item" key={i} data-pwr style={{ transitionDelay: `${i * 70}ms` }}>
                <h3 style={{ marginTop: 0 }}>{t.titulo}</h3>
                <p>{t.texto}</p>
                {(t.fecha || t.lugar) && (
                  <div className="pw-meta">
                    {t.fecha && <span><FiCalendar /> {t.fecha}</span>}
                    {t.lugar && <span><FiMapPin /> {t.lugar}</span>}
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : <div className="pw-glass pw-empty">Próximamente publicaremos nuestros talleres.</div>}
      </section>

      <section id="contacto" className="pw-sec">
        <div className="pw-head" data-pwr>
          <span className="pw-eyebrow"><i /> Contacto</span>
          <h2 className="pw-h2">Hablemos</h2>
        </div>
        {datosContacto.length ? (
          <div className="pw-contact">
            {datosContacto.map((d) => {
              const Tag = d.href ? "a" : "div";
              return (
                <Tag key={d.k} className="pw-glass" data-pwr {...(d.href ? { href: d.href, target: "_blank", rel: "noopener noreferrer" } : {})}>
                  <small>{d.k}</small><span>{d.v}</span>
                </Tag>
              );
            })}
          </div>
        ) : <div className="pw-glass pw-empty">Próximamente publicaremos los datos de contacto.</div>}
      </section>

      <footer className="pw-foot">© {new Date().getFullYear()} {c.titulo} · Todos los derechos reservados</footer>
    </div>
  );
}
