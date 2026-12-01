import { loginSchema } from "@tyf/shared";
import { errorResponse, jsonBody, jsonResponse, type PathsObject } from "../../docs/openapi";
import { apiPath } from "../../routes";

export const authDocs: PathsObject = {
  [apiPath("/auth/login")]: {
    post: {
      tags: ["Auth"],
      summary: "Log in",
      operationId: "login",
      requestBody: jsonBody(loginSchema),
      responses: {
        "200": jsonResponse("Logged in"),
        "400": errorResponse("Invalid input"),
        "401": errorResponse("Wrong email or password"),
      },
    },
  },
};
