import { describe, expect, it } from "vitest";
import { formatPeso, slugify } from "./format";

describe("formatPeso", () => {
  it("formats centavos as pesos", () => {
    expect(formatPeso(15000)).toBe("₱150.00");
  });
});

describe("slugify", () => {
  it("makes clean slugs", () => {
    expect(slugify("TYF Youth Conference 2027: Inside Out!")).toBe("tyf-youth-conference-2027-inside-out");
  });
});
