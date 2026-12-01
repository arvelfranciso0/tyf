import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const modulesDir = path.resolve(import.meta.dirname, "../modules");

/** Lists every .ts file under a folder, recursively. */
function tsFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return tsFiles(full);
    return entry.name.endsWith(".ts") ? [full] : [];
  });
}

describe("database access", () => {
  it("goes through withDb in every module, so row-level security always applies", () => {
    const offenders = tsFiles(modulesDir)
      .filter((file) => !file.endsWith(".test.ts"))
      .filter((file) => /lib\/prisma["']|getPrisma\(/.test(readFileSync(file, "utf8")))
      .map((file) => path.relative(modulesDir, file));
    expect(offenders, "use withDb(actor, tx => ...) from lib/db instead of getPrisma()").toEqual([]);
  });
});
