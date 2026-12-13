// Decide, a partir del sistema PHP, el estatus real de cada paciente y qué registros duplicados
// no deben entrar como paciente (y a cuál se le pasan sus datos).
//
// Reglas:
//  - El estatus vigente es el del último movimiento en paciente_cambio_estatus.
//  - Un paciente con baja por DUPLICADO (causa 4) no cuenta, igual que en el sistema anterior.
//    Sus datos pasan al registro vigente con la misma CURP o, si no, con el mismo nombre,
//    ambas cosas con la misma fecha de nacimiento.
//  - Dos registros vigentes con la misma CURP entran los dos, como en el sistema anterior:
//    el de ID menor conserva la CURP y el otro entra sin CURP (no se puede repetir).

const ESTATUS_BAJA = 2;
const CAUSA_DUPLICADO = 4;

const normalizar = (s) =>
  String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/\s+/g, " ").trim();
const fecha = (f) => (f instanceof Date ? f.toISOString().slice(0, 10) : String(f || "").slice(0, 10));

const claveCurp = (p) => normalizar(p.paciente_curp);
const claveNombre = (p) =>
  normalizar(`${p.paciente_nombre} ${p.paciente_ap_pat} ${p.paciente_ap_mat || ""}`) + "|" + fecha(p.paciente_fe_nac);

function planear(pacientes, cambios) {
  const estatus = new Map(); // id → { estatus, causa }
  for (const c of [...cambios].sort((a, b) => a.paciente_cambio_estatus_cve - b.paciente_cambio_estatus_cve)) {
    estatus.set(Number(c.paciente_cve), {
      estatus: Number(c.paciente_estatus_cve) || 1,
      causa: Number(c.paciente_causabaja_cve) || null,
    });
  }

  const marcado = (id) => {
    const e = estatus.get(id);
    return e?.estatus === ESTATUS_BAJA && e?.causa === CAUSA_DUPLICADO;
  };

  const descartados = new Map(); // id → id que recibe sus datos (null: no hay a quién pasarlos)
  const sinCurp = new Set();
  const porCurp = new Map();
  const porNombre = new Map();
  const ordenados = [...pacientes].sort((a, b) => a.paciente_cve - b.paciente_cve);

  // Primero los registros válidos, para que ellos ocupen la CURP
  for (const p of ordenados) {
    const id = Number(p.paciente_cve);
    if (marcado(id)) continue;
    const curp = claveCurp(p);
    if (curp && porCurp.has(curp)) sinCurp.add(id);
    else if (curp) porCurp.set(curp, p);
    if (!porNombre.has(claveNombre(p))) porNombre.set(claveNombre(p), p);
  }

  for (const p of ordenados) {
    const id = Number(p.paciente_cve);
    if (!marcado(id)) continue;
    const mismaCurp = porCurp.get(claveCurp(p));
    const destino =
      mismaCurp && fecha(mismaCurp.paciente_fe_nac) === fecha(p.paciente_fe_nac)
        ? mismaCurp
        : porNombre.get(claveNombre(p));
    descartados.set(id, destino ? Number(destino.paciente_cve) : null);
  }

  return { estatus, descartados, sinCurp };
}

module.exports = { planear };
