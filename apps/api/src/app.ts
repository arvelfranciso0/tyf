import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { env } from "./config/env";
import { docsRouter } from "./docs/docs.routes";
import { logger } from "./lib/logger";
import { actor } from "./middleware/actor";
import { errorHandler, notFound } from "./middleware/error-handler";
import { healthRouter } from "./modules/health/health.routes";
import { API_PREFIX, DOCS_PATH, HEALTH_PATH, v1Router } from "./routes";

/** Builds the Express app without listening, so tests can use it directly. */
export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(pinoHttp({ logger }));
  app.use(actor);

  if (env.API_DOCS ?? env.NODE_ENV !== "production") app.use(DOCS_PATH, docsRouter());
  app.use(HEALTH_PATH, healthRouter);
  app.use(API_PREFIX, v1Router());

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
