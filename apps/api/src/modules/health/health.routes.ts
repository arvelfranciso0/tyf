import { Router } from "express";

export const healthRouter = Router();

/** Liveness check used by Railway. */
healthRouter.get("/", (_req, res) => {
  res.json({ status: "ok" });
});
