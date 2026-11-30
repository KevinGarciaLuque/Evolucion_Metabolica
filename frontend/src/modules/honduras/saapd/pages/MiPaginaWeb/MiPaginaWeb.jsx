// "Mi página web" de Honduras: usa el editor compartido con el Layout de SAAPD.
import Layout from "../../../../../shared/components/Layout";
import api from "../../../../../shared/api/axios";
import EditorPaginaWeb from "../../../../../shared/pages/EditorPaginaWeb";

export default function MiPaginaWeb() {
  return <EditorPaginaWeb api={api} Contenedor={Layout} />;
}
