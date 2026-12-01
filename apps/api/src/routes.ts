import { Router } from "express";

export const API_ROOT = "/api";
export const API_PREFIX = `${API_ROOT}/v1`;
export const HEALTH_PATH = `${API_ROOT}/health`;
export const DOCS_PATH = `${API_ROOT}/docs`;

/** Builds the full documented path for a module route, e.g. apiPath("/auth/login") -> "/api/v1/auth/login". */
export function apiPath(path: string): string {
  return `${API_PREFIX}${path}`;
}

/** Mounts every feature module under /api/v1. Add new modules here. */
export function v1Router(): Router {
  const router = Router();
  return router;
}
