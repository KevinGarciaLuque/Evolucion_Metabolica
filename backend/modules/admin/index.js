// Super Admin ALAD (base alad_master)
// Registro del módulo: server.js descubre este archivo y llama a montar(app).
import adminTenantsRoutes from "./routes/tenants.routes.js";
import paginasWebRoutes from "./routes/paginasWeb.routes.js";
import miPaginaWebRoutes from "./routes/miPaginaWeb.routes.js";

export const codigo = "admin";

export function montar(app) {
  app.use("/api/mi-pagina-web", miPaginaWebRoutes);
  app.use("/api/admin/tenants", adminTenantsRoutes);
  app.use("/api/admin/paginas-web", paginasWebRoutes);
}
