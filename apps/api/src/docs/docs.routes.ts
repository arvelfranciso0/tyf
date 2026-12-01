import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import { buildOpenApiDocument } from "./openapi";

/** Serves the OpenAPI JSON at /api/docs/openapi.json and Swagger UI at /api/docs. */
export function docsRouter(): Router {
  const router = Router();
  const document = buildOpenApiDocument();

  router.get("/openapi.json", (_req, res) => {
    res.json(document);
  });
  router.use(
    "/",
    swaggerUi.serve,
    swaggerUi.setup(document, {
      customSiteTitle: "TYF API docs",
      swaggerOptions: { persistAuthorization: true, displayRequestDuration: true },
    }),
  );
  return router;
}
