// Texto de un PDF clínico. Si el PDF viene como imágenes (sin texto seleccionable) se lee con OCR
// dentro del propio servidor: los datos del paciente no salen a ningún servicio externo.
import { createRequire } from "module";
import fs from "fs";

const require = createRequire(import.meta.url);
const { PDFParse } = require("pdf-parse");

const MAX_PAGINAS = 30;
const TRABAJADORES = 2;
const sinTexto = (texto, paginas) => texto.replace(/--\s*\d+\s+of\s+\d+\s*--/g, "").replace(/\s/g, "").length < 40 * paginas;

async function leerImagenes(paginas) {
  const { createWorker } = require("tesseract.js");
  const langPath = require.resolve("@tesseract.js-data/spa/package.json").replace(/package\.json$/, "4.0.0_best_int");
  const trabajadores = await Promise.all(
    Array.from({ length: Math.min(TRABAJADORES, paginas.length) }, async () => {
      const w = await createWorker("spa", 1, { langPath, gzip: true, cacheMethod: "none" });
      await w.setParameters({ tessedit_pageseg_mode: "6" }); // un solo bloque: conserva "Etiqueta: valor" en el mismo renglón
      return w;
    })
  );
  try {
    const salida = new Array(paginas.length);
    let siguiente = 0;
    await Promise.all(trabajadores.map(async (w) => {
      while (siguiente < paginas.length) {
        const i = siguiente++;
        salida[i] = (await w.recognize(Buffer.from(paginas[i].data))).data.text; // página completa: recortar por zonas lee mal las tablas
      }
    }));
    return salida;
  } finally {
    await Promise.all(trabajadores.map((w) => w.terminate()));
  }
}

/** Confusiones habituales del OCR en términos clínicos y guiones que deja el borde de las celdas. */
const corregir = (lineas) => lineas.join("\n")
  .replace(/:[ \t]*[—_-]+[ \t]+/g, ": ")
  .replace(/\bHbA[il1]c[ \t]*(?=\d)/g, "HbA1c ")
  .replace(/(\d[ \t]*)meg\b/g, "$1mcg")
  .replace(/\bDlast/g, "Diast")
  // Código CIE al final del renglón: "ES5" → "E55"
  .replace(/ ([DEIM])([\dSO]{2}(?:\.\d)?)$/gm, (_, l, n) => ` ${l}${n.replace(/S/g, "5").replace(/O/g, "0")}`);

/**
 * El membrete de DataHealth se repite en cada página con el médico a la izquierda y el paciente a la derecha,
 * y el OCR los une en el mismo renglón: se aparta todo (hasta "Expediente") y se conservan los datos del paciente.
 * También se quitan los bordes de las tablas, que se leen como "|" o "[".
 */
function separarMembrete(texto) {
  const lineas = texto.split("\n").map((l) => l.replace(/^[\s|[\]_]+|[\s|[\]_]+$/g, "").replace(/\s\|\s/g, " ")).filter(Boolean);
  const fin = lineas.slice(0, 12).findIndex((l) => /Expediente\s*\S?\d{4,}/i.test(l));
  if (fin < 0) return { encabezado: "", cuerpo: corregir(lineas) };
  const encabezado = lineas.slice(0, fin + 1).map((l) => (l.match(/(Paciente:|Sexo:|Fecha de Nacimiento:|CURP:|Expediente).*$/) || [""])[0]).filter(Boolean);
  const titulo = lineas.slice(0, fin).find((l) => /NOTA DE EVOLUCI[OÓ]N/i.test(l)) ? ["CONSULTA - NOTA DE EVOLUCIÓN"] : [];
  return { encabezado: [...titulo, ...encabezado].join("\n"), cuerpo: corregir(lineas.slice(fin + 1)) };
}

/** Ruta del PDF → { texto, ocr }. */
export async function textoDePdf(ruta) {
  const parser = new PDFParse({ data: fs.readFileSync(ruta) });
  try {
    const { text, total } = await parser.getText();
    if (!sinTexto(text, total)) return { texto: text, ocr: false };
    // Se usa la imagen original de cada página (la más grande): volver a dibujar la página degrada el texto
    const { pages } = await parser.getImage({ first: Math.min(total, MAX_PAGINAS), imageDataUrl: false });
    const paginas = pages.map((p) => [...p.images].sort((x, y) => y.width * y.height - x.width * x.height)[0]).filter(Boolean);
    if (!paginas.length) return { texto: text, ocr: false };
    const leidas = await leerImagenes(paginas);
    const partes = leidas.map(separarMembrete);
    return { texto: [partes[0].encabezado, ...partes.map((x) => x.cuerpo)].join("\n"), ocr: true };
  } finally {
    await parser.destroy();
  }
}
