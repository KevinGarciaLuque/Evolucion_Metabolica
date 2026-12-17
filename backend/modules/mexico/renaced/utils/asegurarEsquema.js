// Columnas/tablas que la app necesita y que el sistema viejo (o un respaldo restaurado) no trae.
// Todo es ADITIVO (columnas opcionales): los scripts de importación del sistema PHP siguen
// escribiendo igual. Se vuelve a ejecutar tras cada importación porque restaurar un respaldo
// antiguo puede borrar estas columnas.

// [tabla, columna, definición]
const COLUMNAS = [
  ["tratamiento",      "consulta_id", "BIGINT UNSIGNED DEFAULT NULL"],
  ["tratamiento_oral", "consulta_id", "BIGINT UNSIGNED DEFAULT NULL"],
  ["educacion",        "consulta_id", "BIGINT UNSIGNED DEFAULT NULL"],
  ["toxicomanias",     "consulta_id", "BIGINT UNSIGNED DEFAULT NULL"],
  ["evento",           "consulta_id", "BIGINT UNSIGNED DEFAULT NULL"],
  ["escaneo_mcg",      "extras",      "TEXT DEFAULT NULL"],
  ["unidad_servicio_salud", "zona_horaria", "VARCHAR(64) DEFAULT NULL"], // zona horaria propia de la clínica
  // Permiso que el Super Admin da (o quita) a un Administrador para ver/gestionar Clínicas y Usuarios. Apagado por defecto.
  ["usuario",          "gestiona_cuentas", "TINYINT(1) NOT NULL DEFAULT 0"],
  // Estado (clave INEGI "09") al que se limita el perfil Consulta estatal (perfil 8).
  ["usuario",          "estado_cve", "VARCHAR(2) DEFAULT NULL"],
  // Dosis total de insulina (U/día): basal, bolo, suma diaria y por kilo de peso
  ["tratamiento",      "total_basal",   "DECIMAL(7,2) DEFAULT NULL"],
  ["tratamiento",      "total_bolo",    "DECIMAL(7,2) DEFAULT NULL"],
  ["tratamiento",      "total_diaria",  "DECIMAL(7,2) DEFAULT NULL"],
  ["tratamiento",      "dosis_por_kilo","DECIMAL(6,3) DEFAULT NULL"],
  ["evaluacion",       "edema_macular", "VARCHAR(2) DEFAULT NULL"], // SI / NO, junto a la retinopatía
  ["diagnostico",      "total_basal",  "DECIMAL(7,2) DEFAULT NULL"],
  ["diagnostico",      "total_bolo",    "DECIMAL(7,2) DEFAULT NULL"],
  ["diagnostico",      "total_diaria",  "DECIMAL(7,2) DEFAULT NULL"],
  ["diagnostico",      "dosis_por_kilo","DECIMAL(6,3) DEFAULT NULL"],
  ["paciente",         "medico_curp", "VARCHAR(18) DEFAULT NULL"], // médico tratante o supervisor (lugar de atención)
  ["paciente",         "anios_estudio", "TINYINT UNSIGNED DEFAULT NULL"],
  ["paciente",         "aviso_ruta",          "VARCHAR(255) DEFAULT NULL"],
  ["paciente",         "consentimiento_ruta", "VARCHAR(255) DEFAULT NULL"],
  // Antecedentes familiares de DM: quiénes de la familia (lista separada por comas: "Mamá, Papá"). `antec_dm*_grado` queda para lo importado.
  ["diagnostico", "antec_dm1_familiares", "VARCHAR(150) DEFAULT NULL"],
  ["diagnostico", "antec_dm2_familiares", "VARCHAR(150) DEFAULT NULL"],
  // Analitos ampliados de laboratorio (los llena el escaneo de exámenes y la hoja de consulta)
  ["laboratorio", "archivo_pdf",         "VARCHAR(255) DEFAULT NULL"],
  ["laboratorio", "glucosa_azar",        "DECIMAL(7,2) DEFAULT NULL"],
  ["laboratorio", "peptido_c_azar",      "DECIMAL(7,3) DEFAULT NULL"],
  ["laboratorio", "acido_urico",         "DECIMAL(6,3) DEFAULT NULL"],
  ["laboratorio", "vitamina_b12",        "DECIMAL(8,2) DEFAULT NULL"],
  ["laboratorio", "vitamina_d",          "DECIMAL(6,2) DEFAULT NULL"],
  ["laboratorio", "anti_insulina",       "DECIMAL(9,2) DEFAULT NULL"],
  ["laboratorio", "anti_islotes",        "DECIMAL(9,2) DEFAULT NULL"],
  ["laboratorio", "anti_zct8",           "DECIMAL(9,2) DEFAULT NULL"],
  ["laboratorio", "anti_tpo",            "DECIMAL(7,1) DEFAULT NULL"],
  ["laboratorio", "creatinina_urinaria", "DECIMAL(7,2) DEFAULT NULL"],
  ["laboratorio", "rel_album_creat",     "DECIMAL(7,2) DEFAULT NULL"],
  ["laboratorio", "volumen_urinario",    "DECIMAL(7,2) DEFAULT NULL"],
  // Medidas corporales ampliadas de la consulta
  ["consulta", "editado_por",        "INT UNSIGNED DEFAULT NULL"], // última corrección de una consulta ya guardada
  ["consulta", "editado_en",         "DATETIME DEFAULT NULL"],
  ["consulta", "ica",                "DECIMAL(5,3) DEFAULT NULL"],
  ["consulta", "musculo_kg",         "DECIMAL(5,2) DEFAULT NULL"],
  ["consulta", "grasa_kg",           "DECIMAL(5,2) DEFAULT NULL"],
  ["consulta", "grasa_pct",          "DECIMAL(5,2) DEFAULT NULL"],
  ["consulta", "grasa_visceral",     "DECIMAL(5,2) DEFAULT NULL"],
  ["consulta", "perimetro_cefalico", "DECIMAL(5,2) DEFAULT NULL"],
  ["antecedentes_go",  "num_embarazos", "TINYINT UNSIGNED DEFAULT NULL"],
  ["antecedentes_go",  "mac_metodos", "VARCHAR(500) DEFAULT NULL"], // métodos anticonceptivos, separados por "; "
  ["tratamiento",      "parametros_insulina", "TEXT DEFAULT NULL"], // RIC, factor de corrección, metas y límites (JSON)
  ["estilovida",       "dias_semana", "TINYINT UNSIGNED DEFAULT NULL"],
  ["estilovida",       "minutos_dia", "SMALLINT UNSIGNED DEFAULT NULL"],
  ["tratamiento",      "fecha_fin",   "DATE DEFAULT NULL"], // cuándo terminó ese tratamiento
  // Detalle de los eventos agudos, como en el sistema anterior
  ["evento", "eventos_semana",       "SMALLINT UNSIGNED DEFAULT NULL"],
  ["evento", "convulsiones",         "CHAR(2) DEFAULT NULL"],
  ["evento", "coma",                 "CHAR(2) DEFAULT NULL"],
  ["evento", "perdida_conocimiento", "CHAR(2) DEFAULT NULL"],
  ["evento", "dias_hospitalizacion", "SMALLINT UNSIGNED DEFAULT NULL"],
  // Consumo de tabaco, alcohol y vapeo: cantidad por frecuencia (DIARIO / SEMANAL / MENSUAL)
  ["toxicomanias", "tabaco_frecuencia",  "VARCHAR(8) DEFAULT NULL"],
  ["toxicomanias", "tabaco_cantidad",    "DECIMAL(7,2) DEFAULT NULL"],
  ["toxicomanias", "tabaco_anios",       "DECIMAL(4,1) DEFAULT NULL"],
  ["toxicomanias", "alcohol_frecuencia", "VARCHAR(8) DEFAULT NULL"],
  ["toxicomanias", "alcohol_cantidad",   "DECIMAL(7,2) DEFAULT NULL"],
  ["toxicomanias", "vape",               "CHAR(2) DEFAULT NULL"],
  ["toxicomanias", "vape_frecuencia",    "VARCHAR(8) DEFAULT NULL"],
  ["toxicomanias", "vape_cantidad",      "DECIMAL(7,2) DEFAULT NULL"],
];

// Índices para agrupar/consultar por consulta
const INDICES = [
  ["tratamiento", "idx_consulta", "consulta_id"],
  ["tratamiento_oral", "idx_consulta", "consulta_id"],
  ["educacion", "idx_consulta", "consulta_id"],
  ["toxicomanias", "idx_consulta", "consulta_id"],
  ["evento", "idx_consulta", "consulta_id"],
  ["estilovida", "idx_consulta", "consulta_id"],
  ["laboratorio", "idx_consulta", "consulta_id"],
  ["evaluacion", "idx_consulta", "consulta_id"],
];

// Tablas nuevas que no existen en el sistema anterior.
const TABLAS = [
  // Consulta a medio capturar: una por paciente y usuario. No es parte del expediente hasta que se finaliza.
  `CREATE TABLE IF NOT EXISTS consulta_borrador (
     id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
     paciente_id BIGINT UNSIGNED NOT NULL,
     usuario_id INT UNSIGNED NOT NULL,
     fecha DATE DEFAULT NULL,
     datos MEDIUMTEXT NOT NULL,
     actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
     UNIQUE KEY uq_pac_usr (paciente_id, usuario_id),
     INDEX idx_usr (usuario_id)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  // Cómo estaba una consulta antes de cada corrección
  `CREATE TABLE IF NOT EXISTS consulta_edicion (
     id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
     consulta_id BIGINT UNSIGNED NOT NULL,
     paciente_id BIGINT UNSIGNED NOT NULL,
     usuario_id INT UNSIGNED DEFAULT NULL,
     antes MEDIUMTEXT NOT NULL,
     creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
     INDEX idx_consulta (consulta_id)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  // Respuestas Sí / No de eventos agudos (un "No" no genera evento, pero debe quedar registrado).
  // `origen_cve` es el registro del sistema anterior, para no repetirlo al recuperar datos.
  `CREATE TABLE IF NOT EXISTS evento_cuestionario (
     id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
     paciente_id BIGINT UNSIGNED NOT NULL,
     consulta_id BIGINT UNSIGNED DEFAULT NULL,
     fecha DATE NOT NULL,
     hipo_leve CHAR(2) DEFAULT NULL,
     hipo_nivel1 CHAR(2) DEFAULT NULL,
     hipo_nivel2 CHAR(2) DEFAULT NULL,
     hipo_inadvertida CHAR(2) DEFAULT NULL,
     hipo_severa CHAR(2) DEFAULT NULL,
     glucagon_disp CHAR(2) DEFAULT NULL,
     glucagon_uso CHAR(2) DEFAULT NULL,
     cetoacidosis CHAR(2) DEFAULT NULL,
     hospitalizacion CHAR(2) DEFAULT NULL,
     usuario_id INT UNSIGNED DEFAULT NULL,
     origen_cve BIGINT UNSIGNED DEFAULT NULL,
     fecha_captura DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
     UNIQUE KEY uq_origen (origen_cve),
     INDEX idx_pac (paciente_id, fecha)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  // Todos los resultados de un examen que no tienen columna propia en `laboratorio` (biometría, química, orina…)
  `CREATE TABLE IF NOT EXISTS laboratorio_resultado (
     id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
     laboratorio_id BIGINT UNSIGNED NOT NULL,
     paciente_id BIGINT UNSIGNED NOT NULL,
     fecha_muestra DATE DEFAULT NULL,
     laboratorio_origen VARCHAR(80) DEFAULT NULL,
     nombre VARCHAR(120) NOT NULL,
     valor DECIMAL(14,4) DEFAULT NULL,
     signo CHAR(1) DEFAULT NULL,
     unidad VARCHAR(30) DEFAULT NULL,
     referencia VARCHAR(80) DEFAULT NULL,
     origen VARCHAR(10) DEFAULT NULL,
     INDEX idx_lab (laboratorio_id),
     INDEX idx_pac (paciente_id, fecha_muestra)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  // Documentos clínicos del paciente (notas de evolución, recetas…): el PDF se guarda en uploads/renaced_documentos
  `CREATE TABLE IF NOT EXISTS paciente_documento (
     id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
     paciente_id BIGINT UNSIGNED NOT NULL,
     tipo VARCHAR(30) NOT NULL DEFAULT 'otro',
     titulo VARCHAR(200) DEFAULT NULL,
     fecha_documento DATE DEFAULT NULL,
     archivo VARCHAR(255) NOT NULL,
     nombre_original VARCHAR(255) DEFAULT NULL,
     tamano INT UNSIGNED DEFAULT NULL,
     hash_sha256 CHAR(64) DEFAULT NULL,
     usuario_id INT UNSIGNED DEFAULT NULL,
     creado_en DATETIME DEFAULT CURRENT_TIMESTAMP,
     INDEX idx_pac (paciente_id, fecha_documento),
     INDEX idx_hash (paciente_id, hash_sha256)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  // Estudios de ultrasonido: se guarda el PDF y el texto del informe (sin extraer valores)
  `CREATE TABLE IF NOT EXISTS ultrasonido (
     id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
     paciente_id BIGINT UNSIGNED NOT NULL,
     fecha_estudio DATE DEFAULT NULL,
     estudio VARCHAR(150) DEFAULT NULL,
     sucursal VARCHAR(80) DEFAULT NULL,
     ultrasonografista VARCHAR(120) DEFAULT NULL,
     indicacion TEXT,
     tecnica TEXT,
     hallazgos MEDIUMTEXT,
     conclusion TEXT,
     sugerencia TEXT,
     archivo_pdf VARCHAR(255) DEFAULT NULL,
     usuario_id INT UNSIGNED DEFAULT NULL,
     creado_en DATETIME DEFAULT CURRENT_TIMESTAMP,
     INDEX idx_pac (paciente_id, fecha_estudio)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
];

const listos = new Set();

/**
 * Crea lo que falte. Es idempotente y se recuerda por base de datos hasta `forzar`.
 * @param {import("mysql2/promise").Pool} pool
 * @param {string} dbKey  Identificador de la base (para no repetir la verificación)
 * @param {boolean} [forzar] Repetir aunque ya se haya verificado (tras importar un respaldo)
 */
export async function asegurarEsquema(pool, dbKey, forzar = false) {
  if (!forzar && listos.has(dbKey)) return;

  const [tablas] = await pool.query(
    "SELECT TABLE_NAME t FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()"
  );
  const existentes = new Set(tablas.map((r) => r.t));

  const [cols] = await pool.query(
    "SELECT TABLE_NAME t, COLUMN_NAME c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()"
  );
  const tieneCol = new Set(cols.map((r) => `${r.t}.${r.c}`));

  for (const [tabla, col, def] of COLUMNAS) {
    if (existentes.has(tabla) && !tieneCol.has(`${tabla}.${col}`)) {
      await pool.query(`ALTER TABLE \`${tabla}\` ADD COLUMN \`${col}\` ${def}`);
      tieneCol.add(`${tabla}.${col}`);
    }
  }

  const [idx] = await pool.query(
    "SELECT TABLE_NAME t, INDEX_NAME i FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE()"
  );
  const tieneIdx = new Set(idx.map((r) => `${r.t}.${r.i}`));
  for (const [tabla, nombre, col] of INDICES) {
    if (existentes.has(tabla) && tieneCol.has(`${tabla}.${col}`)) {
      if (!tieneIdx.has(`${tabla}.${nombre}`)) {
        await pool.query(`ALTER TABLE \`${tabla}\` ADD INDEX \`${nombre}\` (\`${col}\`)`);
      }
    }
  }

  // Perfil "Administrador de Clínica": crea y gestiona al personal de su propia clínica.
  if (existentes.has("perfil")) {
    await pool.query(
      "INSERT IGNORE INTO perfil (id, nombre, nivel) VALUES (6, 'Administrador de Clínica', 2)"
    );
    // Consulta nacional: ve todas las clínicas del país, solo lectura, sin administrar.
    await pool.query(
      "INSERT IGNORE INTO perfil (id, nombre, nivel) VALUES (7, 'Consulta nacional', 3)"
    );
    // Consulta estatal: como el perfil ESTATAL del sistema anterior; solo lectura, solo su estado, sin identidad del paciente.
    await pool.query(
      "INSERT IGNORE INTO perfil (id, nombre, nivel) VALUES (8, 'Consulta estatal', 3)"
    );
  }

  // Clases de antidiabéticos que el sistema anterior no tenía (ids altos para no chocar con los importados)
  if (existentes.has("cat_antidiabetico")) {
    await pool.query(
      `INSERT IGNORE INTO cat_antidiabetico (id, nombre) VALUES
        (20, 'INHIBIDORES DE SGLT1/2'), (21, 'AGONISTAS DUALES GIP/GLP-1'), (22, 'ANÁLOGOS DE AMILINA (PRAMLINTIDA)')`
    );
  }

  // Tablas nuevas (sin llaves foráneas: los respaldos del sistema PHP se restauran sin ellas)
  for (const sql of TABLAS) await pool.query(sql);

  listos.add(dbKey);
}

/** Obliga a re-verificar en la siguiente llamada (p. ej. después de importar). */
export function olvidarEsquema(dbKey) {
  listos.delete(dbKey);
}
