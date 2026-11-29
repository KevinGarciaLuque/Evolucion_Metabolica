import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import RenacedLayout from "../components/RenacedLayout";
import { useRenacedAuth } from "../context/RenacedAuthContext";
import {
  getUsuarioRenaced, createUsuarioRenaced, updateUsuarioRenaced, getClinicasRenaced, getMedicosCatalogo } from "../api/renacedApi";

import { ESTADOS_INEGI } from "../utils/perfiles";
const PERFILES_BASE = [
  { id: 5, label: "Investigador de Clínica" },
  { id: 2, label: "Médico" },
  { id: 3, label: "Asistente" },
  { id: 4, label: "Enfermera" },
];
const PERFIL_ADMIN_CLINICA = { id: 6, label: "Administrador de Clínica" };
const PERFIL_CONSULTA = { id: 7, label: "Consulta nacional (solo lectura, todo el país, sin identidad del paciente)" };
const PERFIL_ESTATAL = { id: 8, label: "Consulta estatal (solo lectura, un estado, sin identidad del paciente)" };
// Solo el Super Admin (sesión de impersonación) puede ascender a alguien a
// Administrador del país — evita que un admin normal se auto-otorgue más acceso.
const PERFIL_ADMIN = { id: 1, label: "Administrador" };

const INITIAL = {
  nombre_completo: "",
  username: "",
  email: "",
  password: "",
  perfil_id: 2,
  unidad_servicio_id: "",
  estado_cve: "",
  recurso_humano_curp: "",
  activo: 1,
  gestiona_cuentas: 0,
};

export default function RenacedUsuarioForm() {
  const navigate = useNavigate();
  const { id }   = useParams();
  const esEdicion = Boolean(id);

  const [form, setForm]       = useState(INITIAL);
  const [cargando, setCargando] = useState(esEdicion);
  const [guardando, setGuardando] = useState(false);
  const [error, setError]     = useState("");
  const [exito, setExito]     = useState("");
  const [verPass, setVerPass] = useState(false);
  const [clinicas, setClinicas] = useState([]);
  const [medicos, setMedicos]   = useState([]);
  const { usuario: sesion } = useRenacedAuth();
  const esSuperAdmin = !!sesion?.super_admin;
  // Administrador de Clínica: solo crea personal de su clínica (sin administradores).
  const esAdminClinica = sesion?.perfil_id === 6 && !esSuperAdmin;
  const PERFILES = esAdminClinica ? PERFILES_BASE
    : esSuperAdmin ? [PERFIL_ADMIN, PERFIL_ADMIN_CLINICA, PERFIL_CONSULTA, PERFIL_ESTATAL, ...PERFILES_BASE]
    : [PERFIL_ADMIN_CLINICA, PERFIL_CONSULTA, PERFIL_ESTATAL, ...PERFILES_BASE];
  const esAdministrador = [1, 7, 8].includes(Number(form.perfil_id)); // no se asignan a una clínica
  const esEstatal = Number(form.perfil_id) === 8;

  useEffect(() => {
    getMedicosCatalogo().then((r) => setMedicos(r.data)).catch(() => setMedicos([]));
  }, []);

  useEffect(() => {
    if (esAdminClinica) return; // su clínica es fija; además ese listado es solo del admin del país
    getClinicasRenaced()
      .then((r) => setClinicas(r.data.filter((c) => c.activo)))
      .catch(() => setClinicas([]));
  }, []);

  useEffect(() => {
    if (!esEdicion) return;
    getUsuarioRenaced(id)
      .then((r) => {
        const u = r.data;
        setForm({
          nombre_completo: u.nombre_completo || "",
          username: u.username || "",
          email: u.email || "",
          password: "",
          perfil_id: u.perfil_id,
          unidad_servicio_id: u.unidad_servicio_id || "",
          estado_cve: u.estado_cve || "",
          recurso_humano_curp: u.recurso_humano_curp || "",
          activo: u.activo,
          gestiona_cuentas: u.gestiona_cuentas ? 1 : 0,
        });
      })
      .catch(() => setError("No se pudo cargar el usuario"))
      .finally(() => setCargando(false));
  }, [id, esEdicion]);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? (checked ? 1 : 0) : value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setExito("");

    if (!form.nombre_completo.trim() || !form.username.trim()) {
      setError("Nombre completo y username son requeridos");
      return;
    }
    if (!esEdicion && !form.password.trim()) {
      setError("La contraseña es requerida al crear un usuario");
      return;
    }
    if (esEstatal && !form.estado_cve) {
      setError("Selecciona el estado del perfil Consulta estatal");
      return;
    }
    if (!esAdministrador && !esAdminClinica && !form.unidad_servicio_id) {
      setError("Debes asignar una clínica al usuario");
      return;
    }

    const payload = { ...form };
    if (esAdministrador) payload.unidad_servicio_id = null;
    if (!esEstatal) delete payload.estado_cve;
    if (!payload.password) delete payload.password;
    if (!payload.email) delete payload.email;

    setGuardando(true);
    try {
      if (esEdicion) {
        await updateUsuarioRenaced(id, payload);
        setExito("Usuario actualizado correctamente");
        setTimeout(() => navigate("/renaced/usuarios"), 1200);
      } else {
        await createUsuarioRenaced(payload);
        setExito("Usuario creado correctamente");
        setTimeout(() => navigate("/renaced/usuarios"), 1200);
      }
    } catch (e) {
      setError(e.response?.data?.error || "Error al guardar usuario");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <RenacedLayout>
      <div className="page-header">
        <div>
          <h1>{esEdicion ? "Editar usuario" : "Nuevo usuario"}</h1>
          <p className="page-subtitle">
            {esEdicion ? "Modifica los datos del usuario RENACED" : "Registra un médico, asistente o enfermera"}
          </p>
        </div>
        <button className="btn btn-outline" onClick={() => navigate("/renaced/usuarios")}>
          ← Volver
        </button>
      </div>

      {cargando ? (
        <div className="loading">Cargando…</div>
      ) : (
        <div className="card" style={{ maxWidth: 560 }}>
          {error && (
            <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: 8, padding: "10px 14px", marginBottom: 16, color: "#dc2626", fontSize: 14 }}>
              {error}
            </div>
          )}
          {exito && (
            <div style={{ background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 8, padding: "10px 14px", marginBottom: 16, color: "#16a34a", fontSize: 14 }}>
              {exito}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label className="form-label">Nombre completo *</label>
              <input
                name="nombre_completo"
                value={form.nombre_completo}
                onChange={handleChange}
                placeholder="Ej. Dra. María López García"
                required
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <label className="form-label">Username *</label>
                <input
                  name="username"
                  value={form.username}
                  onChange={handleChange}
                  placeholder="Ej. dra.lopez"
                  required
                  autoComplete="off"
                />
              </div>
              <div>
                <label className="form-label">Email</label>
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="correo@ejemplo.com"
                  autoComplete="off"
                />
              </div>
            </div>

            <div>
              <label className="form-label">
                Contraseña {esEdicion ? "(dejar vacío para no cambiar)" : "*"}
              </label>
              <div style={{ position: "relative" }}>
                <input
                  name="password"
                  type={verPass ? "text" : "password"}
                  value={form.password}
                  onChange={handleChange}
                  placeholder={esEdicion ? "Nueva contraseña (opcional)" : "Contraseña"}
                  autoComplete="new-password"
                  required={!esEdicion}
                  style={{ paddingRight: 56 }}
                />
                <button
                  type="button"
                  onClick={() => setVerPass((v) => !v)}
                  style={{
                    position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                    background: "none", border: "none", cursor: "pointer", color: "#64748b", fontSize: 12, fontWeight: 600,
                  }}
                >
                  {verPass ? "Ocultar" : "Ver"}
                </button>
              </div>
            </div>

            <div>
              <label className="form-label">Perfil *</label>
              <select
                name="perfil_id"
                value={form.perfil_id}
                onChange={(e) => setForm((f) => ({ ...f, perfil_id: Number(e.target.value) }))}
                required
              >
                {PERFILES.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">Médico vinculado <span style={{ color: "#94a3b8", fontWeight: 400 }}>(opcional)</span></label>
              <select
                name="recurso_humano_curp"
                value={form.recurso_humano_curp}
                onChange={(e) => setForm((f) => ({ ...f, recurso_humano_curp: e.target.value }))}
              >
                <option value="">Sin vincular</option>
                {medicos.map((m) => (
                  <option key={m.curp} value={m.curp}>{m.nombre} · {m.curp}</option>
                ))}
              </select>
              <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>
                Las consultas que capture este usuario quedarán a nombre de este médico.
              </p>
            </div>

            {esEstatal ? (
              <div>
                <label className="form-label">Estado *</label>
                <select
                  name="estado_cve"
                  value={form.estado_cve}
                  onChange={(e) => setForm((f) => ({ ...f, estado_cve: e.target.value }))}
                  required
                >
                  <option value="">Selecciona un estado…</option>
                  {ESTADOS_INEGI.map(([cve, nombre]) => <option key={cve} value={cve}>{nombre}</option>)}
                </select>
                <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>
                  Solo verá (en solo lectura y sin nombre del paciente) las clínicas de este estado.
                </p>
              </div>
            ) : esAdministrador ? (
              <p style={{ fontSize: 13, color: "#64748b", margin: 0, background: "#f8fafc", padding: "10px 14px", borderRadius: 8 }}>
                Este perfil ve todas las clínicas del país — no se asigna a ninguna en particular.
                {Number(form.perfil_id) === 7 && " No ve el nombre ni los datos que identifican al paciente."}
              </p>
            ) : esAdminClinica ? (
              <p style={{ fontSize: 13, color: "#64748b", margin: 0, background: "#f8fafc", padding: "10px 14px", borderRadius: 8 }}>
                El usuario se creará en tu clínica{sesion?.unidad_nombre ? `: ${sesion.unidad_nombre}` : ""}.
              </p>
            ) : (
              <div>
                <label className="form-label">Clínica *</label>
                <select
                  name="unidad_servicio_id"
                  value={form.unidad_servicio_id}
                  onChange={(e) => setForm((f) => ({ ...f, unidad_servicio_id: e.target.value }))}
                  required
                >
                  <option value="">Selecciona una clínica…</option>
                  {clinicas.map((c) => (
                    <option key={c.id} value={c.id}>{c.nombre}</option>
                  ))}
                </select>
                <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>
                  El usuario solo verá pacientes y reportes de esta clínica.
                </p>
              </div>
            )}

            {esEdicion && (
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <input
                  id="activo"
                  name="activo"
                  type="checkbox"
                  checked={form.activo === 1}
                  onChange={handleChange}
                  style={{ width: "auto" }}
                />
                <label htmlFor="activo" style={{ margin: 0, cursor: "pointer" }}>
                  Usuario activo
                </label>
              </div>
            )}

            {esSuperAdmin && (Number(form.perfil_id) === 1 || Number(form.perfil_id) === 6) && (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input id="gestiona_cuentas" name="gestiona_cuentas" type="checkbox" checked={form.gestiona_cuentas === 1} onChange={handleChange} style={{ width: "auto" }} />
                  <label htmlFor="gestiona_cuentas" style={{ margin: 0, cursor: "pointer" }}>
                    Puede ver y gestionar {Number(form.perfil_id) === 6 ? "Usuarios de su clínica" : "Clínicas y Usuarios"}
                  </label>
                </div>
                <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>Permiso que solo el Super Admin puede dar o quitar. Apagado por defecto.</p>
              </div>
            )}

            <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => navigate("/renaced/usuarios")}
                disabled={guardando}
              >
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" disabled={guardando}>
                {guardando ? "Guardando…" : esEdicion ? "Guardar cambios" : "Crear usuario"}
              </button>
            </div>
          </form>
        </div>
      )}
    </RenacedLayout>
  );
}
