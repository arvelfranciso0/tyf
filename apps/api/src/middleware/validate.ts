import { fieldErrors } from "@tyf/shared";
import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { HttpError } from "../lib/http-error";

type Source = "body" | "query" | "params";

/** Validates a request part with a Zod schema and stores the parsed value in `res.locals[source]`. */
export function validate(schema: ZodType, source: Source = "body"): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(
        new HttpError("VALIDATION", "Please check the highlighted fields", fieldErrors(result.error)),
      );
    }
    res.locals[source] = result.data;
    next();
  };
}
