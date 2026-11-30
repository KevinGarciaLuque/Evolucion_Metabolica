// Fotos del equipo incluidas en el sistema. En el editor se elige una por su clave;
// también se puede pegar la dirección (https://…) de una imagen.
import lesby from "../../assets/Lesvy.png";
import leonela from "../../assets/Leonela.png";
import paloma from "../../assets/Dra. Paloma Almendares.png";
import raquel from "../../assets/Dra Raquel Faradji.png";

export const FOTOS = { lesby, leonela, paloma, raquel };

export const urlFoto = (foto) => {
  if (!foto) return null;
  if (FOTOS[foto]) return FOTOS[foto];
  return /^(https?:)?\/\//.test(foto) || foto.startsWith("/") ? foto : null;
};
