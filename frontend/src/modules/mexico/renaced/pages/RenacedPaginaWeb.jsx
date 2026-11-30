// Página web del país (RENACED): el Administrador del país edita portada, carrusel, equipo, etc.
import RenacedLayout from "../components/RenacedLayout";
import apiRenaced from "../api/axiosRenaced";
import EditorPaginaWeb from "../../../../shared/pages/EditorPaginaWeb";

export default function RenacedPaginaWeb() {
  return <EditorPaginaWeb api={apiRenaced} Contenedor={RenacedLayout} />;
}
