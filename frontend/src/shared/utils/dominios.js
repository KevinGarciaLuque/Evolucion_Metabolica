// RENACED México conserva el dominio de su sistema anterior. Por él, la página web está en "/"
// y el inicio de sesión en "/registro/", como antes.
export const ES_DOMINIO_RENACED_MX = /^(www\.)?renaced-diabetestipo1\.mx$/i.test(window.location.hostname);

// Dirección de toda la plataforma (todos los países).
export const URL_PLATAFORMA = "https://evolucion-metabolica.vercel.app/";
export const ES_PLATAFORMA = window.location.hostname === new URL(URL_PLATAFORMA).hostname;

// Desde la plataforma, la página web de RENACED México se abre en su propio dominio.
// En desarrollo y en otros dominios se usan las rutas normales.
export const destinoEnDominioPropio = (ruta) =>
  ES_PLATAFORMA && ruta === "/mexico/renaced" ? "https://renaced-diabetestipo1.mx/" : ruta;
