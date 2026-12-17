import api from "./axiosRenaced";

const BASE = "/renaced";

// ── Pacientes ─────────────────────────────────────────────────────────────────
export const getPacientes    = (params)  => api.get(`${BASE}/pacientes`, { params });
export const getPaciente     = (id)      => api.get(`${BASE}/pacientes/${id}`);
export const getUnidadesPaciente = ()    => api.get(`${BASE}/pacientes/unidades`);
export const getMedicosPaciente  = (unidadId) => api.get(`${BASE}/pacientes/medicos`, { params: unidadId ? { unidad_id: unidadId } : {} });
export const createPaciente  = (data)    => api.post(`${BASE}/pacientes`, data);
export const updatePaciente  = (id, data) => api.put(`${BASE}/pacientes/${id}`, data);
export const checkCurpPaciente = (curp, excludeId) => api.get(
  `${BASE}/pacientes/check-curp/${encodeURIComponent(curp)}`,
  excludeId ? { params: { exclude_id: excludeId } } : undefined
);

// ── Diagnóstico clínico ───────────────────────────────────────────────────────
export const getDiagnosticoClinico  = (pacId)       => api.get(`${BASE}/diagnostico/${pacId}`);
export const saveDiagnosticoClinico = (pacId, data) => api.put(`${BASE}/diagnostico/${pacId}`, data);

// ── Consultas ─────────────────────────────────────────────────────────────────
export const getConsultas    = (pacId)       => api.get(`${BASE}/pacientes/${pacId}/consultas`);
export const createConsulta  = (pacId, data) => api.post(`${BASE}/pacientes/${pacId}/consultas`, data);
// Consulta completa: visita + laboratorio, tratamiento, complicaciones y educación (solo lo que traiga datos)
// Historial: una visita por fecha con todo lo registrado (incluye lo importado del sistema anterior)
export const getHistorialConsultas = (pacId) => api.get(`${BASE}/pacientes/${pacId}/consultas/historial`);
export const getMedicosConsulta = (pacId) => api.get(`${BASE}/pacientes/${pacId}/consultas/medicos`);
export const getMedicoActual = (pacId) => api.get(`${BASE}/pacientes/${pacId}/consultas/medico-actual`);
export const getMedicosCatalogo = () => api.get(`${BASE}/usuarios/medicos`);
export const createHojaConsulta = (pacId, data) => api.post(`${BASE}/pacientes/${pacId}/consultas/hoja`, data);

// Borrador (consulta a medio capturar) y corrección de consultas guardadas
export const getBorrador     = (pacId)        => api.get(`${BASE}/pacientes/${pacId}/consultas/borrador`);
export const saveBorrador    = (pacId, datos) => api.put(`${BASE}/pacientes/${pacId}/consultas/borrador`, { datos });
export const deleteBorrador  = (pacId)        => api.delete(`${BASE}/pacientes/${pacId}/consultas/borrador`);
export const getMisBorradores = ()            => api.get(`${BASE}/borradores`);
export const getConsultaParaEditar = (pacId, id)    => api.get(`${BASE}/pacientes/${pacId}/consultas/${id}/edicion`);
export const updateHojaConsulta    = (pacId, id, data) => api.put(`${BASE}/pacientes/${pacId}/consultas/${id}/hoja`, data);

// ── Laboratorio ───────────────────────────────────────────────────────────────
export const getLaboratorios  = (pacId)       => api.get(`${BASE}/pacientes/${pacId}/laboratorio`);
// Lee un PDF de examen y devuelve valores para rellenar el formulario (no guarda)
export const escanearExamenPDF = (pacId, archivo, laboratorio) => {
  const fd = new FormData();
  fd.append("pdf", archivo);
  return api.post(`${BASE}/pacientes/${pacId}/laboratorio/escanear${laboratorio ? `?laboratorio=${encodeURIComponent(laboratorio)}` : ""}`, fd, { headers: { "Content-Type": "multipart/form-data" } });
};
export const createLaboratorio =(pacId, data) => api.post(`${BASE}/pacientes/${pacId}/laboratorio`, data);
// Resto de los resultados de un examen (los que no tienen columna propia) y laboratorios reconocidos
export const getResultadosExtraLab = (pacId, labId) => api.get(`${BASE}/pacientes/${pacId}/laboratorio/${labId}/resultados`);
export const getLaboratoriosSoportados = (pacId) => api.get(`${BASE}/pacientes/${pacId}/laboratorio/soportados`);

// ── Ultrasonidos (se guarda el PDF y el texto del informe) ───────────────────
export const getUltrasonidos   = (pacId)       => api.get(`${BASE}/pacientes/${pacId}/ultrasonidos`);
export const createUltrasonido = (pacId, data) => api.post(`${BASE}/pacientes/${pacId}/ultrasonidos`, data);
export const deleteUltrasonido = (pacId, id)   => api.delete(`${BASE}/pacientes/${pacId}/ultrasonidos/${id}`);
export const escanearUltrasonidoPDF = (pacId, archivo) => {
  const fd = new FormData();
  fd.append("pdf", archivo);
  return api.post(`${BASE}/pacientes/${pacId}/ultrasonidos/escanear`, fd, { headers: { "Content-Type": "multipart/form-data" } });
};

// ── Tratamiento ───────────────────────────────────────────────────────────────
export const getTratamiento    = (pacId)       => api.get(`${BASE}/pacientes/${pacId}/tratamiento`);
export const finalizarTratamiento = (pacId, data) => api.put(`${BASE}/pacientes/${pacId}/tratamiento/finalizar`, data);
export const createTratamiento = (pacId, data) => api.post(`${BASE}/pacientes/${pacId}/tratamiento`, data);
export const createTratamientoOtx = (pacId, data)        => api.post(`${BASE}/pacientes/${pacId}/tratamiento/otros`, data);
export const updateTratamientoOtx = (pacId, otxId, data) => api.put(`${BASE}/pacientes/${pacId}/tratamiento/otros/${otxId}`, data);
export const deleteTratamientoOtx = (pacId, otxId)       => api.delete(`${BASE}/pacientes/${pacId}/tratamiento/otros/${otxId}`);
export const createAjusteDosis    = (pacId, data)           => api.post(`${BASE}/pacientes/${pacId}/tratamiento/ajustes`, data);
export const updateAjusteDosis    = (pacId, ajusteId, data) => api.put(`${BASE}/pacientes/${pacId}/tratamiento/ajustes/${ajusteId}`, data);
export const deleteAjusteDosis    = (pacId, ajusteId)       => api.delete(`${BASE}/pacientes/${pacId}/tratamiento/ajustes/${ajusteId}`);

// ── Evaluación ────────────────────────────────────────────────────────────────
export const getEvaluaciones   = (pacId)       => api.get(`${BASE}/pacientes/${pacId}/evaluacion`);
export const createEvaluacion  = (pacId, data) => api.post(`${BASE}/pacientes/${pacId}/evaluacion`, data);
export const getEvaluacionesComplementarias = (pacId) => api.get(`${BASE}/pacientes/${pacId}/evaluacion/complementarias`);
export const createEvaluacionComplementaria = (pacId, data)         => api.post(`${BASE}/pacientes/${pacId}/evaluacion/complementarias`, data);
export const updateEvaluacionComplementaria = (pacId, compId, data) => api.put(`${BASE}/pacientes/${pacId}/evaluacion/complementarias/${compId}`, data);
export const deleteEvaluacionComplementaria = (pacId, compId)       => api.delete(`${BASE}/pacientes/${pacId}/evaluacion/complementarias/${compId}`);

// ── Monitoreo ─────────────────────────────────────────────────────────────────
export const getMonitoreo      = (pacId)       => api.get(`${BASE}/pacientes/${pacId}/monitoreo`);
export const createMonitoreo   = (pacId, data)        => api.post(`${BASE}/pacientes/${pacId}/monitoreo`, data);
export const updateMonitoreo   = (pacId, monId, data) => api.put(`${BASE}/pacientes/${pacId}/monitoreo/${monId}`, data);
export const deleteMonitoreo   = (pacId, monId)       => api.delete(`${BASE}/pacientes/${pacId}/monitoreo/${monId}`);

// ── Escaneo de PDF (monitoreo continuo de glucosa) ───────────────────────────
export const subirEscaneoPDF = (pacId, archivo, tipo) => {
  const fd = new FormData();
  fd.append("pdf", archivo);
  return api.post(`${BASE}/escaneos/upload/${pacId}`, fd, {
    params: tipo ? { tipo } : undefined,
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60000,
  });
};
export const getMonitoresEscaneo = ()     => api.get(`${BASE}/escaneos/monitores`);
export const confirmarEscaneo   = (data)  => api.post(`${BASE}/escaneos/confirmar`, data);
export const getEscaneos        = (pacId) => api.get(`${BASE}/escaneos/paciente/${pacId}`);
export const deleteEscaneo      = (id)    => api.delete(`${BASE}/escaneos/${id}`);

// ── Educación ─────────────────────────────────────────────────────────────────
export const getEducacion      = (pacId)       => api.get(`${BASE}/pacientes/${pacId}/educacion`);
export const createEducacion   = (pacId, data) => api.post(`${BASE}/pacientes/${pacId}/educacion`, data);

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const getDashboardResumen = (params) => api.get(`${BASE}/dashboard/resumen`, { params });
export const getPendientes = (params) => api.get(`${BASE}/pendientes`, { params });
export const descargarPendientes = (params) => api.get(`${BASE}/pendientes/excel`, { params, responseType: "blob" });
export const getIndicadores = (params) => api.get(`${BASE}/indicadores`, { params });
export const getPacientesIndicador = (params) => api.get(`${BASE}/indicadores/pacientes`, { params });
export const descargarIndicador = (params) => api.get(`${BASE}/indicadores/excel`, { params, responseType: "blob" });

// ── Mapa ──────────────────────────────────────────────────────────────────────
export const getMapaPacientes = () => api.get(`${BASE}/mapa`);

// ── Catálogos ─────────────────────────────────────────────────────────────────
export const getCatalogosEvaluacion = () => api.get(`${BASE}/catalogos/evaluacion`);
export const getCatalogosDispositivos = () => api.get(`${BASE}/catalogos/dispositivos`);
export const buscarColoniasCatalogo = (estado, q) => api.get(`${BASE}/catalogos/colonias`, { params: { estado, q } });

// ── Usuarios (solo Admin) ─────────────────────────────────────────────────────
export const getUsuariosRenaced    = ()          => api.get(`${BASE}/usuarios`);
export const getUsuarioRenaced     = (id)        => api.get(`${BASE}/usuarios/${id}`);
export const createUsuarioRenaced  = (data)      => api.post(`${BASE}/usuarios`, data);
export const updateUsuarioRenaced  = (id, data)  => api.put(`${BASE}/usuarios/${id}`, data);
export const getSaludCuentasRenaced = ()         => api.get(`${BASE}/usuarios/salud`);
export const toggleUsuarioRenaced  = (id)        => api.patch(`${BASE}/usuarios/${id}/toggle`);

// ── Clínicas (solo Admin) ──────────────────────────────────────────────────────
export const getClinicasRenaced          = ()          => api.get(`${BASE}/clinicas`);
export const getEstablecimientosRenaced  = (busqueda)  => api.get(`${BASE}/clinicas/establecimientos`, { params: { busqueda } });
export const createClinicaRenaced        = (data)      => api.post(`${BASE}/clinicas`, data);
export const updateClinicaRenaced        = (id, data)  => api.put(`${BASE}/clinicas/${id}`, data);
export const toggleClinicaRenaced        = (id)        => api.patch(`${BASE}/clinicas/${id}/toggle`);

// ── Comorbilidades crónicas ───────────────────────────────────────────────────
export const getComorbilidad  = (pacId)       => api.get(`${BASE}/pacientes/${pacId}/comorbilidad`);
export const saveComorbilidad = (pacId, data) => api.put(`${BASE}/pacientes/${pacId}/comorbilidad`, data);

// ── Patologías asociadas ──────────────────────────────────────────────────────
export const getPatologia  = (pacId)       => api.get(`${BASE}/pacientes/${pacId}/patologia`);
export const savePatologia = (pacId, data) => api.put(`${BASE}/pacientes/${pacId}/patologia`, data);

// ── Antecedentes Gineco-Obstétricos ──────────────────────────────────────────
export const getAntecedentesGO  = (pacId)       => api.get(`${BASE}/pacientes/${pacId}/antecedentes-go`);
export const saveAntecedentesGO = (pacId, data) => api.put(`${BASE}/pacientes/${pacId}/antecedentes-go`, data);

// ── Eventos (hipoglucemia, cetoacidosis, hospitalización) ─────────────────────
export const getCuestionarioEventos = (pacId) => api.get(`${BASE}/pacientes/${pacId}/eventos/cuestionario`);
export const getEventos    = (pacId)       => api.get(`${BASE}/pacientes/${pacId}/eventos`);
export const createEvento  = (pacId, data) => api.post(`${BASE}/pacientes/${pacId}/eventos`, data);
export const deleteEvento  = (pacId, id)   => api.delete(`${BASE}/pacientes/${pacId}/eventos/${id}`);

// ── Estilo de vida ────────────────────────────────────────────────────────────
export const getEstiloVida    = (pacId)       => api.get(`${BASE}/pacientes/${pacId}/estilovida`);
export const createEstiloVida = (pacId, data) => api.post(`${BASE}/pacientes/${pacId}/estilovida`, data);
export const deleteEstiloVida = (pacId, id)   => api.delete(`${BASE}/pacientes/${pacId}/estilovida/${id}`);

// ── Toxicomanías ──────────────────────────────────────────────────────────────
export const getToxicomanias    = (pacId)       => api.get(`${BASE}/pacientes/${pacId}/toxicomanias`);
export const createToxicomanias = (pacId, data) => api.post(`${BASE}/pacientes/${pacId}/toxicomanias`, data);
export const deleteToxicomanias = (pacId, id)   => api.delete(`${BASE}/pacientes/${pacId}/toxicomanias/${id}`);

// ── Reclasificación diagnóstica ───────────────────────────────────────────────
export const getReclasificaciones    = (pacId)       => api.get(`${BASE}/pacientes/${pacId}/reclasificacion`);
export const createReclasificacion   = (pacId, data) => api.post(`${BASE}/pacientes/${pacId}/reclasificacion`, data);
export const deleteReclasificacion   = (pacId, id)   => api.delete(`${BASE}/pacientes/${pacId}/reclasificacion/${id}`);

// ── Embarazo ──────────────────────────────────────────────────────────────────
export const getEmbarazos    = (pacId)           => api.get(`${BASE}/pacientes/${pacId}/embarazos`);
export const createEmbarazo  = (pacId, data)     => api.post(`${BASE}/pacientes/${pacId}/embarazos`, data);
export const updateEmbarazo  = (pacId, id, data) => api.put(`${BASE}/pacientes/${pacId}/embarazos/${id}`, data);
export const deleteEmbarazo  = (pacId, id)       => api.delete(`${BASE}/pacientes/${pacId}/embarazos/${id}`);

// ── Importar base de datos (solo Admin, solo México) ─────────────────────────
export const importarBaseDatosMexico = (archivo) => {
  const formData = new FormData();
  formData.append("archivo", archivo);
  return api.post(`${BASE}/importar-bd`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 5 * 60 * 1000,
  });
};

// Migración del dump del sistema PHP anterior (renaced1.sql) — solo Super Admin
export const iniciarMigracionPHP = (archivo, modo = "fusionar", onProgreso) => {
  const formData = new FormData();
  formData.append("modo", modo); // antes del archivo para que el servidor lo lea
  formData.append("archivo", archivo);
  return api.post(`${BASE}/importar-bd/php`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 10 * 60 * 1000,
    onUploadProgress: onProgreso,
  });
};
export const getEstadoMigracionPHP = (id) => api.get(`${BASE}/importar-bd/php/${id}`);

// ── Reportes / Exportación ────────────────────────────────────────────────────
// Excel: exportación en segundo plano (iniciar → consultar estado → descargar)
export const iniciarExcel   = () => api.post(`${BASE}/reportes/excel/iniciar`);
export const estadoExcel    = (id) => api.get(`${BASE}/reportes/excel/estado/${id}`);
export const descargarExcelListo = (id) => api.get(`${BASE}/reportes/excel/descargar/${id}`, { responseType: "blob", timeout: 10 * 60 * 1000 });
export const descargarExcel = async () => {
  const { data } = await iniciarExcel();
  for (;;) {
    await new Promise((r) => setTimeout(r, 1500));
    const { data: st } = await estadoExcel(data.id);
    if (st.estado === "terminado") return descargarExcelListo(data.id);
    if (st.estado === "error") throw new Error(st.error || "Error al generar el Excel");
  }
};
export const descargarExcelPaciente = (id) =>
  api.get(`${BASE}/reportes/paciente/${id}/excel`, { responseType: "blob", timeout: 2 * 60 * 1000 });
export const getResumenAtenciones = (params) => api.get(`${BASE}/reportes/atenciones/resumen`, { params });
export const descargarAtenciones = (params) =>
  api.get(`${BASE}/reportes/atenciones/excel`, { params, responseType: "blob", timeout: 10 * 60 * 1000 });
export const descargarCSV   = () => api.get(`${BASE}/reportes/csv`,   { responseType: "blob" });
export const descargarPDF   = () => api.get(`${BASE}/reportes/pdf`,   { responseType: "blob" });
export const descargarReporteClinica = (unidadId) =>
  api.get(`${BASE}/reportes/clinica/${unidadId}`, { responseType: "blob" });
export const descargarListadoClinica = (unidadId) =>
  api.get(`${BASE}/reportes/clinica/${unidadId}/listado`, { responseType: "blob", timeout: 10 * 60 * 1000 });

// ── Consentimientos firmados (aviso de privacidad y consentimiento informado) ──
export const getConsentimientos = (pacId) => api.get(`${BASE}/pacientes/${pacId}/consentimientos`);
export const getArchivoConsentimiento = (pacId, tipo) =>
  api.get(`${BASE}/pacientes/${pacId}/consentimientos/${tipo}/archivo`, { responseType: "blob" });
export const subirConsentimiento = (pacId, tipo, archivo) => {
  const fd = new FormData();
  fd.append("archivo", archivo);
  return api.post(`${BASE}/pacientes/${pacId}/consentimientos/${tipo}`, fd, { headers: { "Content-Type": "multipart/form-data" }, timeout: 120000 });
};

// Carga masiva (administrador): qué archivos referencian las fichas y cuáles faltan en el servidor
export const getConsentimientosPendientes = () => api.get(`${BASE}/consentimientos/pendientes`);
export const subirLoteConsentimientos = (archivos, onProgress) => {
  const fd = new FormData();
  for (const a of archivos) fd.append("archivos", a, a.name);
  return api.post(`${BASE}/consentimientos/archivos`, fd, {
    headers: { "Content-Type": "multipart/form-data" }, timeout: 300000, onUploadProgress: onProgress,
  });
};

// ── Historia clínica (PDF de la plataforma de la clínica): lee y devuelve campos, no guarda ─────────────────
export const escanearHistoriaClinicaPDF = (archivo, pacienteId) => {
  const fd = new FormData();
  fd.append("pdf", archivo);
  return api.post(`${BASE}/historia-clinica/escanear${pacienteId ? `?paciente=${pacienteId}` : ""}`, fd, { headers: { "Content-Type": "multipart/form-data" }, timeout: 180000 }); // un PDF en imagen se lee con OCR
};

// ── Notas de evolución y recetas (PDF de la plataforma de la clínica): se leen para rellenar la consulta y se conservan ──
export const escanearNotaEvolucionPDF = (pacId, archivo) => {
  const fd = new FormData();
  fd.append("pdf", archivo);
  return api.post(`${BASE}/pacientes/${pacId}/documentos/escanear`, fd, { headers: { "Content-Type": "multipart/form-data" }, timeout: 180000 });
};
export const getDocumentosPaciente = (pacId) => api.get(`${BASE}/pacientes/${pacId}/documentos`);
export const subirDocumentoPaciente = (pacId, archivo, tipo = "otro") => {
  const fd = new FormData();
  fd.append("tipo", tipo);
  fd.append("pdf", archivo);
  return api.post(`${BASE}/pacientes/${pacId}/documentos`, fd, { headers: { "Content-Type": "multipart/form-data" }, timeout: 120000 });
};
export const getArchivoDocumento = (pacId, id) => api.get(`${BASE}/pacientes/${pacId}/documentos/${id}/archivo`, { responseType: "blob" });
export const borrarDocumentoPaciente = (pacId, id) => api.delete(`${BASE}/pacientes/${pacId}/documentos/${id}`);
