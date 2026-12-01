import { describe, expect, it } from "vitest";
import { fieldErrors } from "../common/api-error";
import { loginSchema } from "./auth.schema";

describe("loginSchema", () => {
  it("accepts an email and password and normalises the email", () => {
    const data = loginSchema.parse({ email: "  Admin@TYF.org ", password: "secret" });
    expect(data.email).toBe("admin@tyf.org");
  });

  it("requires both fields with friendly messages", () => {
    const r = loginSchema.safeParse({});
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(fieldErrors(r.error)).toEqual({
        email: "Enter your email address",
        password: "Enter your password",
      });
    }
  });

  it("rejects an invalid email", () => {
    const r = loginSchema.safeParse({ email: "not-an-email", password: "x" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).email).toMatch(/name@example.com/);
  });
});
