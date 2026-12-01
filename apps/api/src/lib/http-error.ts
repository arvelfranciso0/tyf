import type { ApiError } from "@tyf/shared";

type Code = ApiError["error"]["code"];

const STATUS: Record<Code, number> = {
  VALIDATION: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL: 500,
};

/** An error that maps to a status code and the standard API error body. */
export class HttpError extends Error {
  readonly status: number;

  constructor(
    readonly code: Code,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.status = STATUS[code];
  }

  /** Serialises the error as `{ error: { code, message, fields } }`. */
  toBody(): ApiError {
    return { error: { code: this.code, message: this.message, fields: this.fields } };
  }
}
