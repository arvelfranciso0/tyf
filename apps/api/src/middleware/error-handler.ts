import type { ErrorRequestHandler, RequestHandler } from "express";
import { HttpError } from "../lib/http-error";
import { logger } from "../lib/logger";

/** Responds 404 for routes that no module handles. */
export const notFound: RequestHandler = (_req, _res, next) => {
  next(new HttpError("NOT_FOUND", "Route not found"));
};

/** Converts any thrown error into the standard API error body. */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json(err.toBody());
    return;
  }
  logger.error({ err }, "Unhandled error");
  res.status(500).json(new HttpError("INTERNAL", "Something went wrong").toBody());
};
