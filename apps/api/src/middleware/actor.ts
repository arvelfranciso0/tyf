import type { RequestHandler, Response } from "express";
import { type Actor, PUBLIC_ACTOR } from "../lib/db";

/** Sets `res.locals.actor` to PUBLIC unless an earlier middleware (login session) already set it. */
export const actor: RequestHandler = (_req, res, next) => {
  res.locals.actor ??= PUBLIC_ACTOR;
  next();
};

/** Returns the request's actor for passing to services and `withDb`. */
export function getActor(res: Response): Actor {
  return (res.locals.actor as Actor | undefined) ?? PUBLIC_ACTOR;
}
