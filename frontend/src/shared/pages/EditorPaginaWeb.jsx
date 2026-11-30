// Editor de la página web pública de un país: lo usan el administrador del país y el Super Admin
// para publicar portada (con carrusel de imágenes y videos), equipo, proyectos, servicios y talleres.
// El Super Admin decide cuándo la página queda activa.
// Props: api (axios con el token de quien edita), Contenedor (el Layout de cada módulo),
// pais (solo Super Admin: código del país que edita).
import { useEffect, useState } from "react";
import PaginaWebVista, { infoVideo } from "./PaginaWebVista";
import { FOTOS, urlFoto } from "./fotosPagina";

const campo = { width: "100%", padding: "9px 11px", border: "1px solid #cbd5e1", borderRadius: 8, font: "inherit", boxSizing: "border-box" };
const etiqueta = { display: "block", fontSize: 12, fontWeight: 600, color: "#475569", margin: "10px 0 4px" };

function Campo({ label, value, onChange, area, ...rest }) {
  const Tag = area ? "textarea" : "input";
  return (
    <label>
      <span style={etiqueta}>{label}</span>
      <Tag style={{ ...campo, ...(area ? { minHeight: 80, resize: "vertical" } : {}) }} value={value ?? ""}
        onChange={(e) => onChange(e.target.value)} {...rest} />
    </label>
  );
}

// Lista editable de tarjetas: agregar, quitar y mover.
function Lista({ titulo, items, onChange, vacio, nuevo, render }) {
  const set = (i, patch) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const mover = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const a = [...items]; [a[i], a[j]] = [a[j], a[i]]; onChange(a);
  };
  return (
    <section className="card" style={{ padding: 18, marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <h3 style={{ margin: 0 }}>{titulo}</h3>
        <button type="button" className="btn btn-primary" onClick={() => onChange([...items, nuevo])}>+ Agregar</button>
      </div>
      {items.length === 0 && <p style={{ color: "#94a3b8", margin: "8px 0 0" }}>{vacio}</p>}
      {items.map((it, i) => (
        <div key={i} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, marginTop: 12, background: "#f8fafc" }}>
          {render(it, (patch) => set(i, patch))}
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button type="button" className="btn" disabled={i === 0} onClick={() => mover(i, -1)}>↑ Subir</button>
            <button type="button" className="btn" disabled={i === items.length - 1} onClick={() => mover(i, 1)}>↓ Bajar</button>
            <button type="button" className="btn" style={{ marginLeft: "auto", color: "#b91c1c" }}
              onClick={() => onChange(items.filter((_, j) => j !== i))}>Quitar</button>
          </div>
        </div>
      ))}
    </section>
  );
}

export default function EditorPaginaWeb({ api, Contenedor: Layout, pais }) {
  const params = pais ? { pais } : undefined;
  const [pagina, setPagina] = useState(null);
  const [c, setC] = useState(null);
  const [msg, setMsg] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [vista, setVista] = useState(false);

  useEffect(() => {
    api.get("/mi-pagina-web", { params })
      .then((r) => { setPagina(r.data); setC(r.data.contenido); })
      .catch((e) => setMsg({ ok: false, t: e.response?.data?.error || "No se pudo cargar la página" }));
  }, []);

  const set = (patch) => setC((x) => ({ ...x, ...patch }));

  const [subiendo, setSubiendo] = useState(false);
  const [enlaceVideo, setEnlaceVideo] = useState("");
  const agregarVideo = () => {
    const url = enlaceVideo.trim();
    if (!/^https:\/\//.test(url) || !infoVideo(url)) {
      setMsg({ ok: false, t: "Pega un enlace https de YouTube, Vimeo o un archivo .mp4/.webm" });
      return;
    }
    setMsg(null);
    setC((x) => ({ ...x, carrusel: [...(x.carrusel || []), { video: url }].slice(0, 12) }));
    setEnlaceVideo("");
  };
  const moverImg = (i, d) => setC((x) => {
    const a = [...(x.carrusel || [])], j = i + d;
    if (j < 0 || j >= a.length) return x;
    [a[i], a[j]] = [a[j], a[i]];
    return { ...x, carrusel: a };
  });
  const subirImagenes = async (files) => {
    setSubiendo(true); setMsg(null);
    try {
      for (const f of Array.from(files)) {
        const fd = new FormData();
        fd.append("imagen", f);
        const { data } = await api.post("/mi-pagina-web/imagen", fd, { params });
        setC((x) => ({ ...x, carrusel: [...(x.carrusel || []), { imagen: data.url }].slice(0, 12) }));
      }
    } catch (e) {
      setMsg({ ok: false, t: e.response?.data?.error || "No se pudo subir la imagen" });
    } finally {
      setSubiendo(false);
    }
  };

  const guardar = async () => {
    setGuardando(true); setMsg(null);
    try {
      await api.put("/mi-pagina-web", { contenido: c }, { params });
      setMsg({ ok: true, t: "Cambios guardados" });
      setPagina((p) => ({ ...p, creada: true }));
    } catch (e) {
      setMsg({ ok: false, t: e.response?.data?.error || "No se pudo guardar" });
    } finally {
      setGuardando(false);
    }
  };

  if (!c) return <Layout><div style={{ padding: 24 }}>{msg ? msg.t : "Cargando…"}</div></Layout>;

  if (vista) {
    return (
      <div>
        <div style={{ background: "#fef3c7", color: "#92400e", padding: "8px 16px", fontSize: 13, display: "flex", justifyContent: "space-between", position: "relative", zIndex: 100 }}>
          <span>Vista previa de tus cambios (aún sin guardar si no pulsaste Guardar)</span>
          <button className="btn" onClick={() => setVista(false)}>← Volver al editor</button>
        </div>
        <PaginaWebVista pagina={{ ...pagina, contenido: c }} onIniciarSesion={() => {}} />
      </div>
    );
  }

  const ct = c.contacto || {};
  return (
    <Layout>
      <div style={{ padding: 24, maxWidth: 900 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h1 style={{ margin: 0, flex: 1 }}>Mi página web</h1>
          <button className="btn" onClick={() => setVista(true)}>Vista previa</button>
          <button className="btn btn-primary" onClick={guardar} disabled={guardando}>{guardando ? "Guardando…" : "Guardar cambios"}</button>
        </div>
        <p style={{ color: "#64748b" }}>
          Aquí editas lo que ve el público en {window.location.origin}{pagina.ruta}. Estado:{" "}
          <strong style={{ color: pagina.activa ? "#16a34a" : "#b45309" }}>{pagina.activa ? "publicada" : "aún no publicada (la activa el Super Admin)"}</strong>.
        </p>
        {msg && <div style={{ background: msg.ok ? "#f0fdf4" : "#fef2f2", color: msg.ok ? "#15803d" : "#b91c1c", padding: 10, borderRadius: 8, marginBottom: 12 }}>{msg.t}</div>}

        <section className="card" style={{ padding: 18, marginBottom: 16 }}>
          <h3 style={{ marginTop: 0 }}>Portada</h3>
          <Campo label="Título de la portada" value={c.titulo} onChange={(v) => set({ titulo: v })} />
          <Campo label="Nombre corto del menú superior (p. ej. SAAPD)" value={c.siglas} onChange={(v) => set({ siglas: v })} />
          <Campo label="Frase principal" value={c.eslogan} onChange={(v) => set({ eslogan: v })} />
          <Campo label="Quiénes somos (texto de introducción)" area value={c.sobre_nosotros} onChange={(v) => set({ sobre_nosotros: v })} />
          <label>
            <span style={etiqueta}>Color de acento</span>
            <input type="color" value={c.color || "#0b3a6b"} onChange={(e) => set({ color: e.target.value })} style={{ width: 60, height: 36, border: "none", background: "none" }} />
          </label>
        </section>

        <section className="card" style={{ padding: 18, marginBottom: 16 }}>
          <h3 style={{ marginTop: 0 }}>Carrusel de la portada</h3>
          <p style={{ color: "#64748b", margin: "0 0 10px", fontSize: 14 }}>
            La portada actual (moléculas) es la primera. Las imágenes y videos que agregues aparecen después, uno tras otro, en la misma portada. Imágenes mejor horizontales (JPG, PNG o WEBP, hasta 8 MB). Los videos se agregan con su enlace (YouTube, Vimeo o un archivo .mp4/.webm) y se ven sin sonido.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {(c.carrusel || []).map((it, i) => (
              <div key={i} style={{ width: 170, border: "1px solid #e2e8f0", borderRadius: 10, padding: 8, background: "#f8fafc" }}>
                {it.video
                  ? <div style={{ height: 96, borderRadius: 6, background: "#0b1f3a", color: "#fff", display: "grid", placeItems: "center", textAlign: "center", fontSize: 12, padding: 6, overflow: "hidden", wordBreak: "break-all" }}>
                      ▶ Video<br />{it.video.replace(/^https:\/\/(www\.)?/, "").slice(0, 40)}
                    </div>
                  : <img src={urlFoto(it.imagen)} alt="" style={{ width: "100%", height: 96, objectFit: "cover", borderRadius: 6, display: "block" }} />}
                <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
                  <button type="button" className="btn" disabled={i === 0} onClick={() => moverImg(i, -1)}>←</button>
                  <button type="button" className="btn" disabled={i === c.carrusel.length - 1} onClick={() => moverImg(i, 1)}>→</button>
                  <button type="button" className="btn" style={{ marginLeft: "auto", color: "#b91c1c" }}
                    onClick={() => set({ carrusel: c.carrusel.filter((_, j) => j !== i) })}>Quitar</button>
                </div>
              </div>
            ))}
          </div>
          <label className="btn btn-primary" style={{ display: "inline-block", marginTop: 12, cursor: "pointer" }}>
            {subiendo ? "Subiendo…" : "+ Agregar imagen"}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden disabled={subiendo || (c.carrusel || []).length >= 12}
              onChange={(e) => { subirImagenes(e.target.files); e.target.value = ""; }} />
          </label>
          <span style={{ marginLeft: 10, fontSize: 12, color: "#94a3b8" }}>Máximo 12. Recuerda pulsar “Guardar cambios”.</span>
          <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
            <input style={{ ...campo, flex: 1, minWidth: 220 }} placeholder="Enlace del video (https://youtu.be/…, vimeo.com/… o .mp4)"
              value={enlaceVideo} onChange={(e) => setEnlaceVideo(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); agregarVideo(); } }} />
            <button type="button" className="btn btn-primary" disabled={(c.carrusel || []).length >= 12} onClick={agregarVideo}>+ Agregar video</button>
          </div>
        </section>

        <section className="card" style={{ padding: 18, marginBottom: 16 }}>
          <h3 style={{ marginTop: 0 }}>Nuestra historia</h3>
          <Campo label="Historia" area value={c.historia} onChange={(v) => set({ historia: v })} />
        </section>

        <Lista titulo="Nuestro camino (hitos)" items={c.hitos} onChange={(hitos) => set({ hitos })}
          vacio="Sin hitos." nuevo={{ anio: "", texto: "" }}
          render={(h, up) => (<>
            <Campo label="Año (opcional)" value={h.anio} onChange={(v) => up({ anio: v })} />
            <Campo label="Qué pasó" value={h.texto} onChange={(v) => up({ texto: v })} />
          </>)} />

        <Lista titulo="Nuestro equipo" items={c.equipo} onChange={(equipo) => set({ equipo })}
          vacio="Aún no hay integrantes." nuevo={{ nombre: "", cargo: "", bio: "", foto: "" }}
          render={(m, up) => (<>
            <Campo label="Nombre" value={m.nombre} onChange={(v) => up({ nombre: v })} />
            <Campo label="Cargo o especialidad" value={m.cargo} onChange={(v) => up({ cargo: v })} />
            <Campo label="Presentación breve" area value={m.bio} onChange={(v) => up({ bio: v })} />
            <label>
              <span style={etiqueta}>Foto</span>
              <select style={campo} value={FOTOS[m.foto] ? m.foto : (m.foto ? "otra" : "")}
                onChange={(e) => up({ foto: e.target.value === "otra" ? "https://" : e.target.value })}>
                <option value="">Sin foto</option>
                {Object.keys(FOTOS).map((k) => <option key={k} value={k}>{k.charAt(0).toUpperCase() + k.slice(1)}</option>)}
                <option value="otra">Otra (dirección de imagen)</option>
              </select>
            </label>
            {m.foto && !FOTOS[m.foto] && <Campo label="Dirección de la imagen (https://…)" value={m.foto} onChange={(v) => up({ foto: v })} />}
          </>)} />

        <Lista titulo="Proyectos" items={c.proyectos} onChange={(proyectos) => set({ proyectos })}
          vacio="Aún no hay proyectos." nuevo={{ titulo: "", texto: "", estado: "en_curso", fecha: "" }}
          render={(p, up) => (<>
            <Campo label="Título" value={p.titulo} onChange={(v) => up({ titulo: v })} />
            <Campo label="Descripción" area value={p.texto} onChange={(v) => up({ texto: v })} />
            <label>
              <span style={etiqueta}>Estado</span>
              <select style={campo} value={p.estado} onChange={(e) => up({ estado: e.target.value })}>
                <option value="en_curso">En curso</option>
                <option value="proximo">Próximo</option>
                <option value="finalizado">Finalizado</option>
              </select>
            </label>
            <Campo label="Fecha (texto libre, p. ej. “Marzo 2027”)" value={p.fecha} onChange={(v) => up({ fecha: v })} />
          </>)} />

        <Lista titulo="Publicaciones" items={c.publicaciones || []} onChange={(publicaciones) => set({ publicaciones })}
          vacio="Aún no hay publicaciones. Si no agregas ninguna, la sección no aparece en la página."
          nuevo={{ tipo: "articulo", cita: "", anio: "", enlace: "", titulo: "", revista: "", resumen: "", pubmed: "" }}
          render={(x, up) => (<>
            <label>
              <span style={etiqueta}>Tipo</span>
              <select style={campo} value={x.tipo} onChange={(e) => up({ tipo: e.target.value })}>
                <option value="articulo">Artículo en revista</option>
                <option value="congreso">Congreso / póster / abstract</option>
                <option value="libro">Libro o capítulo</option>
              </select>
            </label>
            <Campo label="Título (opcional, se muestra destacado)" value={x.titulo} onChange={(v) => up({ titulo: v })} />
            <Campo label="Revista o congreso (opcional)" value={x.revista} onChange={(v) => up({ revista: v })} />
            <Campo label="Resumen para la vista previa (opcional)" area value={x.resumen} onChange={(v) => up({ resumen: v })} />
            <Campo label="Cita completa (autores, título, revista o congreso)" area value={x.cita} onChange={(v) => up({ cita: v })} />
            <Campo label="Año" value={x.anio} maxLength={4} onChange={(v) => up({ anio: v.replace(/D/g, "") })} />
            <Campo label="Enlace (DOI o URL, opcional)" value={x.enlace} onChange={(v) => up({ enlace: v })} />
          </>)} />

        <Lista titulo="Servicios" items={c.servicios} onChange={(servicios) => set({ servicios })}
          vacio="Aún no hay servicios." nuevo={{ titulo: "", texto: "" }}
          render={(s, up) => (<>
            <Campo label="Nombre del servicio" value={s.titulo} onChange={(v) => up({ titulo: v })} />
            <Campo label="Descripción" area value={s.texto} onChange={(v) => up({ texto: v })} />
          </>)} />

        <Lista titulo="Talleres y eventos" items={c.talleres} onChange={(talleres) => set({ talleres })}
          vacio="Aún no hay talleres." nuevo={{ titulo: "", texto: "", fecha: "", lugar: "" }}
          render={(t, up) => (<>
            <Campo label="Título" value={t.titulo} onChange={(v) => up({ titulo: v })} />
            <Campo label="Descripción" area value={t.texto} onChange={(v) => up({ texto: v })} />
            <Campo label="Fecha y hora" value={t.fecha} onChange={(v) => up({ fecha: v })} />
            <Campo label="Lugar o modalidad (p. ej. Virtual)" value={t.lugar} onChange={(v) => up({ lugar: v })} />
          </>)} />

        <section className="card" style={{ padding: 18, marginBottom: 16 }}>
          <h3 style={{ marginTop: 0 }}>Contacto</h3>
          <Campo label="Correo" value={ct.correo} onChange={(v) => set({ contacto: { ...ct, correo: v } })} />
          <Campo label="Teléfono" value={ct.telefono} onChange={(v) => set({ contacto: { ...ct, telefono: v } })} />
          <Campo label="WhatsApp (con código de país)" value={ct.whatsapp} onChange={(v) => set({ contacto: { ...ct, whatsapp: v } })} />
          <Campo label="Dirección" value={ct.direccion} onChange={(v) => set({ contacto: { ...ct, direccion: v } })} />
        </section>

        <button className="btn btn-primary" onClick={guardar} disabled={guardando}>{guardando ? "Guardando…" : "Guardar cambios"}</button>
      </div>
    </Layout>
  );
}
