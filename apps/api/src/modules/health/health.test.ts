import { walkInSchema } from "@tyf/shared";
import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../app";
import { errorHandler } from "../../middleware/error-handler";
import { validate } from "../../middleware/validate";

describe("GET /api/health", () => {
  it("returns ok", async () => {
    const res = await request(createApp()).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});

describe("error handling", () => {
  it("returns the standard 404 body", async () => {
    const res = await request(createApp()).get("/api/v1/nope");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("returns field errors from shared schemas", async () => {
    const app = express().use(express.json());
    app.post("/walk-in", validate(walkInSchema), (_req, res) => res.json(res.locals.body));
    app.use(errorHandler);

    const res = await request(app).post("/walk-in").send({ eventId: "e1", payment: "CASH", age: 15 });
    expect(res.status).toBe(400);
    expect(res.body.error.fields).toMatchObject({
      name: "Enter a full name",
      guardianName: expect.any(String),
    });
  });
});
