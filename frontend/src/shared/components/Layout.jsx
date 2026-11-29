import { VERSION } from "../data/novedades";
import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import TopbarAvisos from "./TopbarAvisos";
import api from "../api/axios";
import apiRenaced from "../../modules/mexico/renaced/api/axiosRenaced";
import { useAuth } from "../context/AuthContext";
import { useRenacedAuth } from "../../modules/mexico/renaced/context/RenacedAuthContext";
import { HiOutlineArrowRightOnRectangle, HiChevronDown, HiOutlineInformationCircle, HiOutlineXMark } from "react-icons/hi2";
import MenuUsuario from "./MenuUsuario";
import "./Layout.css";

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed]     = useState(() => localStorage.getItem("sidebar_collapsed") === "true");
  const [menuOpen, setMenuOpen]       = useState(false);
  const [infoOpen, setInfoOpen]       = useState(false);
  const { usuario, logout, permisos }   = useAuth();
  const ROL_LABEL = { admin: "Administrador", doctor: "Médico", asistente: "Asistente", SUPER_ADMIN: "Super Admin" };
  // Si el Super Admin está dentro de un país RENACED, solo hay sesión de RENACED: de ahí salen nombre y rol del menú
  const { usuario: usuarioRenaced }     = useRenacedAuth();
  const usuarioVisible                  = usuario || usuarioRenaced;
  const PERFIL_RENACED                  = { 1: "Administrador", 2: "Médico", 3: "Asistente", 4: "Enfermera", 5: "Investigador", 6: "Admin. de Clínica", 7: "Consulta nacional", 8: "Consulta estatal" };
  const rolVisible                      = usuario ? (ROL_LABEL[usuario.rol] || usuario.rol) : (usuarioRenaced?.super_admin ? "Super Admin" : PERFIL_RENACED[usuarioRenaced?.perfil_id]);
  const navigate                      = useNavigate();
  const enRenaced                     = useLocation().pathname.startsWith("/renaced");
  const menuRef                       = useRef(null);

  // Cerrar el dropdown al hacer clic fuera
  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleLogout() {
    logout();
    navigate("/login");
  }


  return (
    <div className="layout">
      {/* Overlay móvil */}
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── Topbar desktop ───────────────────────────────────────────── */}
      <header className={`topbar${collapsed ? " topbar--collapsed" : ""}`}>
        {/* Barra móvil: hamburguesa + brand */}
        <button
          className="hamburger"
          onClick={() => setSidebarOpen((o) => !o)}
          aria-label="Abrir menú"
        >
          <span /><span /><span />
        </button>
        <span className="mobile-brand">🩺 Evolución Metabólica</span>

        {/* Espaciador */}
        <div style={{ flex: 1 }} />

        {/* Nombre centrado solo en móvil */}
        <span className="topbar-mobile-brand">Evolución Metabólica</span>

        <div style={{ flex: 1 }} />

        <TopbarAvisos
          api={enRenaced ? apiRenaced : api}
          esSuperAdmin={usuario?.rol === "SUPER_ADMIN"}
          basePacientes={enRenaced ? "/renaced/pacientes" : "/pacientes"}
          storageKey={enRenaced ? "renaced" : "em"}
          alcance={enRenaced ? "mexico" : usuario?.rol === "SUPER_ADMIN" ? "todos" : "honduras"}
        />

        {/* Perfil de usuario */}
        <div className="topbar-user" ref={menuRef}>
          <button
            className={`topbar-user-btn${menuOpen ? " open" : ""}`}
            onClick={() => setMenuOpen((o) => !o)}
            aria-haspopup="true"
            aria-expanded={menuOpen}
          >
            <div className="topbar-avatar">
              {usuarioVisible?.nombre?.[0]?.toUpperCase()}
            </div>
            <div className="topbar-user-info">
              <span className="topbar-user-name">{usuarioVisible?.nombre}</span>
              <span className="topbar-user-role">{rolVisible}</span>
            </div>
            <HiChevronDown size={16} className={`topbar-chevron${menuOpen ? " rotated" : ""}`} />
          </button>

          <MenuUsuario
            abierto={menuOpen}
            onCerrar={() => setMenuOpen(false)}
            onLogout={handleLogout}
            onAcerca={permisos === null || permisos.includes("acerca") ? () => setInfoOpen(true) : undefined}
            nombreApp={enRenaced ? "RENACED" : "Evolución Metabólica"}
            usuario={{
              nombre: usuarioVisible?.nombre,
              subtitulo: usuarioVisible?.email || usuarioVisible?.username || usuarioVisible?.usuario,
              rol: rolVisible,
              datos: [["Sistema", enRenaced ? "RENACED México" : "SAAPD Honduras"]],
            }}
          />
        </div>
      </header>

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => {
          const next = !c;
          localStorage.setItem("sidebar_collapsed", String(next));
          return next;
        })}
      />

      <main className={`layout-main${collapsed ? " layout-main--collapsed" : ""}`}>
        {children}
      </main>

      {/* ── Modal: Acerca del sistema ─────────────────────────────────── */}
      {infoOpen && (
        <div className="info-modal-overlay" onClick={() => setInfoOpen(false)}>
          <div className="info-modal" onClick={(e) => e.stopPropagation()}>
            <div className="info-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <HiOutlineInformationCircle size={22} color="#6366f1" />
                <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700 }}>Acerca del Sistema</h2>
              </div>
              <button className="info-modal-close" onClick={() => setInfoOpen(false)}>
                <HiOutlineXMark size={20} />
              </button>
            </div>
            <div className="info-modal-body">
              <p className="info-modal-lead">
                <strong>Evolución Metabólica</strong> es un sistema clínico especializado en el seguimiento de pacientes con diabetes mellitus tipo 1 y condiciones metabólicas relacionadas.
              </p>

              <div className="info-section">
                <h3>Módulos del sistema</h3>
                <ul className="info-list">
                  <li>
                    <span className="info-badge info-badge-blue">Dashboard</span>
                    Resumen general con estadísticas de pacientes activos, alertas de riesgo y próximas citas del día.
                  </li>
                  <li>
                    <span className="info-badge info-badge-purple">Consolidado</span>
                    Vista global de todos los pacientes con sus indicadores ISPAD (TIR, TAR, TBR, GMI), semáforo de riesgo y última clasificación glucémica.
                  </li>
                  <li>
                    <span className="info-badge info-badge-green">Pacientes</span>
                    Gestión completa de pacientes: datos clínicos, historial de análisis MCG (monitor continuo de glucosa), insulina, alimentación y evolución gráfica de indicadores.
                  </li>
                  <li>
                    <span className="info-badge info-badge-yellow">Subir PDF</span>
                    Carga y procesamiento automático de archivos PDF del MCG. El sistema extrae los valores de TIR, TAR, TBR, GMI y HbA1c mediante inteligencia artificial.
                  </li>
                  <li>
                    <span className="info-badge info-badge-teal">Registro Clínico</span>
                    Registro de consultas médicas por paciente: peso, talla, glucosa en ayunas, HbA1c, tensión arterial, medicamentos, observaciones y plan de tratamiento.
                  </li>
                  <li>
                    <span className="info-badge info-badge-gray">Usuarios</span>
                    Administración de cuentas del sistema con roles: Administrador, Doctor y Asistente. Solo visible para administradores.
                  </li>
                  <li>
                    <span className="info-badge info-badge-red">Auditoría</span>
                    Registro de todas las acciones realizadas en el sistema: inicios de sesión, creación, edición y eliminación de registros. Solo visible para administradores.
                  </li>
                </ul>
              </div>

              <div className="info-footer">
                <span>v{VERSION} · © {new Date().getFullYear()} Kevin Garcia · Todos los derechos reservados</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
