// Edición (Super Admin) de la página web de cualquier país.
import { useParams } from "react-router-dom";
import Layout from "../../../shared/components/Layout";
import api from "../../../shared/api/axios";
import EditorPaginaWeb from "../../../shared/pages/EditorPaginaWeb";

export default function EditarPaginaWeb() {
  const { codigo } = useParams();
  return <EditorPaginaWeb key={codigo} api={api} Contenedor={Layout} pais={codigo} />;
}
