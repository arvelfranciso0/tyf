import type { z } from "zod";

/** Standard API error body: { error: { code, message, fields? } } */
export type ApiError = {
  error: {
    code: "VALIDATION" | "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "INTERNAL";
    message: string;
    fields?: Record<string, string>;
  };
};

/** Maps a ZodError to `{ field: firstMessage }` for forms and API errors. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    fields[key] ??= issue.message;
  }
  return fields;
}
