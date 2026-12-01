import type { RequestHandler } from "express";
import * as authService from "./auth.service";

/** Logs a user in with the validated email and password. */
export const login: RequestHandler = async (req, res) => {
  const user = await authService.login(res.locals.body);
  res.json({ user });
};
export const logout: RequestHandler = async (req, res) => {
  const user = await authService.login(res.locals.body);
  res.json({ user });
};

export const me: RequestHandler = async (req, res) => {
  const user = await authService.login(res.locals.body);
  res.json({ user });
};
