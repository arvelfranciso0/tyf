import type { PathsObject } from "../../docs/openapi";
import { HEALTH_PATH } from "../../routes";

export const healthDocs: PathsObject = {
  [HEALTH_PATH]: {
    get: {
      tags: ["System"],
      summary: "Health check",
      description: "Used by Railway to confirm the API is running.",
      operationId: "getHealth",
      responses: {
        "200": {
          description: "The API is running",
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["status"],
                properties: { status: { type: "string", const: "ok" } },
              },
            },
          },
        },
      },
    },
  },
};
