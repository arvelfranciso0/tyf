import { describe, expect, it } from "vitest";
import { fieldErrors } from "../common/api-error";
import { checkInSchema, registrationSchema, walkInSchema } from "./registration.schema";

const base = { eventId: "e1", name: "Juan Dela Cruz", consent: true, payment: "FREE" } as const;

/** Returns the field error map for an input expected to fail validation. */
function errorsOf(input: unknown): Record<string, string> {
  const r = registrationSchema.safeParse(input);
  if (r.success) throw new Error("expected validation to fail");
  return fieldErrors(r.error);
}

describe("registrationSchema", () => {
  it("accepts a name only (mobile, email and age are optional)", () => {
    const r = registrationSchema.safeParse({ ...base, mobile: "", email: "", age: "" });
    expect(r.success).toBe(true);
  });

  it("requires a name and consent", () => {
    const f = errorsOf({ eventId: "e1", name: " ", payment: "FREE" });
    expect(f.name).toBe("Enter a full name");
    expect(f.consent).toBeDefined();
  });

  it("checks optional fields only when filled in", () => {
    const f = errorsOf({ ...base, mobile: "12345", age: "5" });
    expect(f.mobile).toMatch(/0917 123 4567/);
    expect(f.age).toMatch(/10 to 99/);
  });

  it("accepts PH mobile formats", () => {
    for (const mobile of ["0917 123 4567", "09171234567", "+639171234567"]) {
      expect(registrationSchema.safeParse({ ...base, mobile }).success).toBe(true);
    }
  });

  it("requires guardian details when an age under 18 is given", () => {
    const f = errorsOf({ ...base, age: 15 });
    expect(Object.keys(f).sort()).toEqual(["guardianMobile", "guardianName"]);
    const ok = registrationSchema.safeParse({
      ...base,
      age: 15,
      guardianName: "Ruth",
      guardianMobile: "0918 222 3333",
    });
    expect(ok.success).toBe(true);
  });

  it("does not ask for a guardian when age is blank", () => {
    expect(registrationSchema.safeParse({ ...base, age: "" }).success).toBe(true);
  });

  it("requires a GCash reference only for GCash payment", () => {
    expect(errorsOf({ ...base, payment: "GCASH" }).gcashRef).toBeDefined();
    expect(
      registrationSchema.safeParse({ ...base, payment: "GCASH", gcashRef: "1009 2345 678" }).success,
    ).toBe(true);
  });
});

describe("walkInSchema", () => {
  it("accepts cash and waived payments with a name only", () => {
    for (const payment of ["CASH", "WAIVED"] as const) {
      expect(walkInSchema.safeParse({ ...base, payment }).success).toBe(true);
    }
  });
});

describe("checkInSchema", () => {
  it("normalises lowercase codes", () => {
    expect(checkInSchema.parse({ code: " tyf-4k7q " }).code).toBe("TYF-4K7Q");
  });
  it("rejects malformed codes", () => {
    expect(checkInSchema.safeParse({ code: "4K7Q" }).success).toBe(false);
  });
});
