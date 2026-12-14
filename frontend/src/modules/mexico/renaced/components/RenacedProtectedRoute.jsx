import { esSoloLectura } from "../utils/perfiles";
import { Navigate } from "react-router-dom";
import { useRenacedAuth } from "../context/RenacedAuthContext";

// adminOnly: solo Administrador del país. conClinica: también el Administrador de Clínica (perfil 6).
export default function RenacedProtectedRoute({ children, adminOnly = false, conClinica = false, superAdminOnly = false }) {
  const { usuario, cargando } = useRenacedAuth();

  // Mientras valida el token en background, si hay usuario en estado no bloquear
  if (cargando && !usuario) return null;
  if (!usuario) return <Navigate to="/renaced/login" replace />;
  if (superAdminOnly && !usuario.super_admin) return <Navigate to="/renaced/dashboard" replace />;
  if (adminOnly &&!usuario.super_admin && !((usuario.perfil_id === 1 || (conClinica && usuario.perfil_id === 6)) && usuario.gestiona_cuentas)) return <Navigate to="/renaced/dashboard" replace />;
  // Solo lectura: no abre los formularios de alta o edición ni aunque escriba la dirección
  if (esSoloLectura(usuario) && /\/(nuevo|editar|escanear-pdf|pendientes)\/?$/.test(window.location.pathname)) return <Navigate to="/renaced/pacientes" replace />;
  return children;
}
