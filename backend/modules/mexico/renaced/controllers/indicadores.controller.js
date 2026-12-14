import ExcelJS from "exceljs";
import { INDICADORES, leerFiltros, resumenIndicadores, pacientesDeIndicador, pendientesPorMedico } from "../services/indicadores.js";

// El administrador y la consulta nacional pueden elegir clínica; los demás quedan en la suya (o su estado).
function filtros(req) {
  const elegida = Number(req.query.unidad_id) || null;
  const propia = req.alcance.unidadId;
  let unidadId = req.alcance.esAdmin ? elegida : propia;
  if (elegida && Array.isArray(propia) && propia.map(Number).includes(elegida)) unidadId = elegida;
  return leerFiltros(req.query, unidadId);
}

// Los perfiles de consulta no ven nada que identifique al paciente
const anonimizar = (filas) =>
  filas.map((r) => ({ ...r, nombre: `Paciente #${r.id}`, ap_pat: "", ap_mat: "", expediente: null, folio_renaced: null }));

// Lista de trabajo con nombres: los perfiles de consulta (anónimos) no la usan
async function consultarPendientes(req, pagina) {
  const [[yo]] = await req.db.query("SELECT recurso_humano_curp AS curp FROM usuario WHERE id = ?", [req.usuario.id]);
  const r = await pendientesPorMedico(req.db, {
    unidadId: filtros(req).unidadId,
    medico: String(req.query.medico || "").slice(0, 18),
    miCurp: yo?.curp || "",
    meses: ["0", "12", "24"].includes(req.query.meses) ? Number(req.query.meses) : 24,
    pendiente: req.query.pendiente,
    pagina,
  });
  // "Mis pacientes" solo se ofrece si el usuario tiene pacientes en la lista
  return { ...r, miCurp: r.medicos.some((m) => m.curp === yo?.curp) ? yo.curp : "" };
}

const sinAccesoPendientes = (res) => res.status(403).json({ error: "Tu perfil no puede ver la lista de pendientes" });

export const getPendientes = async (req, res) => {
  try {
    if (req.alcance.anonimo) return sinAccesoPendientes(res);
    res.json(await consultarPendientes(req, Math.max(1, Number.parseInt(req.query.pagina, 10) || 1)));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener los pendientes" });
  }
};

export const excelPendientes = async (req, res) => {
  try {
    if (req.alcance.anonimo) return sinAccesoPendientes(res);
    const r = await consultarPendientes(req, null);
    const filtro = r.tipos.find((t) => t.clave === req.query.pendiente);
    const medico = r.medico === "todos" ? "Todos los médicos" : r.medico === "sin" ? "Sin médico"
      : r.medicos.find((m) => m.curp === r.medico)?.nombre || "Médico";

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", 'attachment; filename="RENACED_Pendientes.xlsx"');
    const libro = new ExcelJS.stream.xlsx.WorkbookWriter({ stream: res, useStyles: true });
    const hoja = libro.addWorksheet("Pendientes", { views: [{ state: "frozen", ySplit: 3 }] });
    const columnas = [["Paciente", 36], ["Expediente", 13], ["Teléfono", 24], ["Edad", 7], ["Tipo de diabetes", 17],
      ["Última consulta", 16], ["Médico", 34], ...r.tipos.map((t) => [t.corto, 11])];
    hoja.columns = columnas.map(([, width]) => ({ width }));
    const titulo = hoja.addRow([`Pendientes: ${filtro ? filtro.nombre : "cualquier pendiente"} — ${r.total} pacientes (${medico})`]);
    titulo.font = { bold: true, size: 13 };
    titulo.commit();
    hoja.addRow(["X = pendiente"]).commit();
    const encabezado = hoja.addRow(columnas.map(([nombre]) => nombre));
    encabezado.font = { bold: true, color: { argb: "FFFFFFFF" } };
    encabezado.eachCell((c) => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } }; });
    encabezado.commit();
    hoja.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: columnas.length } };
    for (const p of r.filas) {
      hoja.addRow([
        [p.nombre, p.ap_pat, p.ap_mat].filter(Boolean).join(" "), p.expediente || "", p.telefonos || "", p.edad ?? "",
        p.tipo_nombre, p.ultima_consulta ? p.ultima_consulta.split("-").reverse().join("/") : "Sin consultas", p.medico || "",
        ...r.tipos.map((t) => (p.pendientes.includes(t.clave) ? "X" : "")),
      ]).commit();
    }
    hoja.commit();
    await libro.commit();
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.status(500).json({ error: "Error al generar el Excel" });
    else res.destroy();
  }
};

export const getIndicadores = async (req, res) => {
  try {
    res.json(await resumenIndicadores(req.db, filtros(req)));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al calcular los indicadores" });
  }
};

export const getPacientesIndicador = async (req, res) => {
  try {
    if (!INDICADORES.has(req.query.indicador)) return res.status(400).json({ error: "Indicador desconocido" });
    const pagina = Math.max(1, Number.parseInt(req.query.pagina, 10) || 1);
    const r = await pacientesDeIndicador(req.db, filtros(req), req.query.indicador, pagina);
    res.json(req.alcance.anonimo ? { ...r, filas: anonimizar(r.filas) } : r);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener los pacientes" });
  }
};

export const excelIndicador = async (req, res) => {
  try {
    const indicador = INDICADORES.get(req.query.indicador);
    if (!indicador) return res.status(400).json({ error: "Indicador desconocido" });
    const f = filtros(req);
    const r = await pacientesDeIndicador(req.db, f, req.query.indicador);
    const anonimo = !!req.alcance.anonimo;
    const filas = anonimo ? anonimizar(r.filas) : r.filas;

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="RENACED_Indicador_${req.query.indicador}.xlsx"`);
    const libro = new ExcelJS.stream.xlsx.WorkbookWriter({ stream: res, useStyles: true });
    const hoja = libro.addWorksheet("Pacientes", { views: [{ state: "frozen", ySplit: 3 }] });
    const columnas = [
      ...(anonimo ? [] : [["Expediente", 14], ["Folio RENACED", 16]]),
      ["Paciente", 36], ["Sexo", 7], ["Edad", 7], ["Tipo de diabetes", 18], ["HbA1c (%)", 11],
      ["Fecha HbA1c", 14], ["Tiempo en rango (%)", 19], ["Clínica", 44],
    ];
    hoja.columns = columnas.map(([, width]) => ({ width }));
    const periodo = f.periodo ? `resultados de los últimos ${f.periodo} meses` : "todo el historial";
    const titulo = hoja.addRow([`${indicador.nombre} — ${r.total} pacientes (${periodo})`]);
    titulo.font = { bold: true, size: 13 };
    titulo.commit();
    hoja.addRow([]).commit();
    const encabezado = hoja.addRow(columnas.map(([nombre]) => nombre));
    encabezado.font = { bold: true, color: { argb: "FFFFFFFF" } };
    encabezado.eachCell((c) => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } }; });
    encabezado.commit();
    for (const p of filas) {
      hoja.addRow([
        ...(anonimo ? [] : [p.expediente || "", p.folio_renaced || ""]),
        [p.nombre, p.ap_pat, p.ap_mat].filter(Boolean).join(" "),
        p.sexo || "", p.edad ?? "", p.tipo_nombre,
        p.hba1c == null ? "" : Number(p.hba1c),
        p.hba1c_fecha ? String(p.hba1c_fecha instanceof Date ? p.hba1c_fecha.toISOString() : p.hba1c_fecha).slice(0, 10) : "",
        p.tir == null ? "" : Number(p.tir),
        p.clinica || "",
      ]).commit();
    }
    hoja.commit();
    await libro.commit();
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.status(500).json({ error: "Error al generar el Excel" });
    else res.destroy();
  }
};
