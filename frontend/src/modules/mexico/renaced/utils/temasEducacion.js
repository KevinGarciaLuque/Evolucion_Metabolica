/** Lista final de temas: los marcados más el escrito a mano. */
export const temasDe = (temas = [], otro = "") => [...temas, otro.trim()].filter(Boolean);
