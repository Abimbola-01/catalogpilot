import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ignored = readFileSync(join(__dirname, "../../.gitignore"), "utf8").split(/\r?\n/).map((line) => line.trim());

describe(".gitignore", () => {
  it("keeps secrets, dependencies and real customer files out of Git", () => {
    for (const rule of ["node_modules/", ".env", ".env.*", "customer-jobs/"]) expect(ignored, rule).toContain(rule);
  });

  it("still allows the example settings file to be committed", () => {
    expect(ignored).toContain("!.env.example");
  });
});
