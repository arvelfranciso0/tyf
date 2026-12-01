import { checkInSchema, registrationSchema, walkInSchema } from "@tyf/shared";
import type {
  OpenAPIObject,
  PathsObject,
  ReferenceObject,
  RequestBodyObject,
  ResponseObject,
  SchemaObject,
} from "openapi3-ts/oas31";
import { type ZodType, z } from "zod";
import { authDocs } from "../modules/auth/auth.docs";
import { healthDocs } from "../modules/health/health.docs";

export type { PathsObject, SchemaObject };

/** Converts a Zod schema to an OpenAPI 3.1 schema describing the request body clients send. */
export function toSchema(schema: ZodType): SchemaObject {
  const { $schema: _, ...json } = z.toJSONSchema(schema, { io: "input", unrepresentable: "any" });
  return json as SchemaObject;
}

/** JSON request body from a shared Zod schema; use this instead of placing toSchema() in requestBody directly. */
export function jsonBody(schema: ZodType, description?: string): RequestBodyObject {
  return { required: true, description, content: { "application/json": { schema: toSchema(schema) } } };
}

/** JSON success response with an optional body schema (Zod schema or plain OpenAPI schema). */
export function jsonResponse(description: string, schema?: ZodType | SchemaObject): ResponseObject {
  if (!schema) return { description };
  const body = schema instanceof z.ZodType ? toSchema(schema) : schema;
  return { description, content: { "application/json": { schema: body } } };
}

/** Builds a `$ref` to a schema in `components.schemas`. */
export function ref(name: string): ReferenceObject {
  return { $ref: `#/components/schemas/${name}` };
}

/** Standard error response for the given description, using the shared ApiError body. */
export function errorResponse(description: string): ResponseObject {
  return { description, content: { "application/json": { schema: ref("ApiError") } } };
}

const apiErrorSchema: SchemaObject = {
  type: "object",
  required: ["error"],
  properties: {
    error: {
      type: "object",
      required: ["code", "message"],
      properties: {
        code: {
          type: "string",
          enum: ["VALIDATION", "UNAUTHORIZED", "FORBIDDEN", "NOT_FOUND", "CONFLICT", "INTERNAL"],
        },
        message: { type: "string" },
        fields: {
          type: "object",
          additionalProperties: { type: "string" },
          description: "One message per invalid field, keyed by field name.",
        },
      },
    },
  },
};

/** Assembles the OpenAPI document from every module's `<feature>.docs.ts`. Add new modules here. */
export function buildOpenApiDocument(): OpenAPIObject {
  const modules: PathsObject[] = [healthDocs, authDocs];

  return {
    openapi: "3.1.0",
    info: {
      title: "Toledo Youth Fusion API",
      version: "1.0.0",
      description:
        "REST API for the TYF website. Errors always use the `ApiError` body. Money is in centavos.",
    },
    servers: [{ url: "/", description: "This server" }],
    tags: [
      { name: "System", description: "Health and status" },
      { name: "Auth", description: "Admin login and sessions" },
    ],
    paths: Object.assign({}, ...modules),
    components: {
      schemas: {
        ApiError: apiErrorSchema,
        RegistrationInput: toSchema(registrationSchema),
        WalkInInput: toSchema(walkInSchema),
        CheckInInput: toSchema(checkInSchema),
      },
      securitySchemes: {
        session: { type: "apiKey", in: "cookie", name: "tyf.sid", description: "Login session cookie" },
      },
    },
  };
}
