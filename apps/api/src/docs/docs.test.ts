import SwaggerParser from "@apidevtools/swagger-parser";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app";
import { buildOpenApiDocument, type SchemaObject } from "./openapi";

describe("API docs", () => {
  it("is a valid OpenAPI 3.1 document", async () => {
    const doc = structuredClone(buildOpenApiDocument());
    await expect(SwaggerParser.validate(doc as never)).resolves.toBeDefined();
  });

  it("serves the document at /api/docs/openapi.json", async () => {
    const res = await request(createApp()).get("/api/docs/openapi.json");
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe("3.1.0");
    expect(res.body.paths["/api/health"].get).toBeDefined();
  });

  it("documents registration with only name, consent, event and payment required", async () => {
    const { components } = buildOpenApiDocument();
    const schema = components?.schemas?.RegistrationInput as SchemaObject;
    expect(schema.required?.sort()).toEqual(["consent", "eventId", "name", "payment"]);
  });

  it("serves Swagger UI at /api/docs/", async () => {
    const res = await request(createApp()).get("/api/docs/");
    expect(res.status).toBe(200);
    expect(res.text).toContain("swagger-ui");
  });
});
