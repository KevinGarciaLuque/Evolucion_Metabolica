// Ruta pública /:pais/:sistema (p. ej. /mexico/renaced). Solo se muestra si el Super Admin
// activó la página; si no existe o está inactiva, se va a la landing general.
import { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { getPaginaPublica } from "../api/publicApi";
import PaginaWebVista from "./PaginaWebVista";
import { ES_DOMINIO_RENACED_MX } from "../utils/dominios";
import Nieve from "../components/Nieve";
import MusicaNavidad from "../components/MusicaNavidad";

// pais y sistema llegan por la dirección, o fijos cuando la página es la raíz de un dominio propio.
export default function PaginaWebPublica(props) {
  const params = useParams();
  const pais = props.pais || params.pais;
  const sistema = props.sistema || params.sistema;
  const [pagina, setPagina] = useState(null);
  const [estado, setEstado] = useState("cargando"); // cargando | ok | no

  useEffect(() => {
    setEstado("cargando");
    getPaginaPublica(pais, sistema)
      .then((r) => { setPagina(r.data); setEstado("ok"); })
      .catch(() => setEstado("no"));
  }, [pais, sistema]);

  if (estado === "cargando") return <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", color: "#64748b" }}>Cargando…</div>;
  // En el dominio propio "/" es esta misma página: si no está activa se va al inicio de sesión.
  if (estado === "no") return <Navigate to={ES_DOMINIO_RENACED_MX ? "/registro/" : "/"} replace />;

  // Recarga completa: el navegador toma el manifest (app instalable) del país.
  return (
    <>
      <PaginaWebVista pagina={pagina} onIniciarSesion={() => window.location.assign(pagina.login)} />
      <Nieve />
      <MusicaNavidad />
    </>
  );
}
