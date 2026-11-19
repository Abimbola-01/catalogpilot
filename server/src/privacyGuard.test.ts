import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "../..");

// Folders that are committed or shown to prospects. Real customer files must never appear in them.
const publicFolders = ["sample-data", "sample-output", "docs"];
const textFile = /\.(md|csv|txt|json)$/i;
const allowedEmailDomains = ["example.com", "example.org", "example.net"];

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

const publicFiles = publicFolders.flatMap((folder) => listFiles(join(root, folder))).filter((f) => textFile.test(f));
const emailPattern = /[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)/g;
const nigerianPhonePattern = /(?:\+?234[\s-]?|\b0)[789][01]\d[\s-]?\d{3}[\s-]?\d{4}\b/;

describe("privacy guard for demos, fixtures and documents", () => {
  it("finds files to scan", () => {
    expect(publicFiles.length).toBeGreaterThan(0);
  });

  it("contains no email addresses except example domains", () => {
    for (const file of publicFiles) {
      const text = readFileSync(file, "utf8");
      for (const match of text.matchAll(emailPattern)) {
        expect(allowedEmailDomains, `${relative(root, file)}: ${match[0]}`).toContain(match[1].toLowerCase());
      }
    }
  });

  it("contains no Nigerian mobile phone numbers", () => {
    for (const file of publicFiles) {
      expect(readFileSync(file, "utf8"), relative(root, file)).not.toMatch(nigerianPhonePattern);
    }
  });

  it("keeps the tracker templates as headers only", () => {
    for (const name of ["prospects.csv", "jobs.csv", "evidence-log.csv"]) {
      const lines = readFileSync(join(root, "docs/templates", name), "utf8").split(/\r?\n/).filter((l) => l.trim() !== "");
      expect(lines, name).toHaveLength(1);
    }
  });

  it("keeps prices out of the message and checklist templates (they live in docs/PACKAGES.md)", () => {
    const templates = listFiles(join(root, "docs/templates"));
    expect(templates.length).toBeGreaterThan(0);
    for (const file of templates) {
      expect(readFileSync(file, "utf8"), relative(root, file)).not.toMatch(/[₦$]\s?\d/);
    }
  });

  it("has the service documents and the new-job script", () => {
    for (const path of ["docs/PACKAGES.md", "docs/SERVICE_PLAYBOOK.md", "docs/PRICING_TEST.md", "docs/OUTREACH_PLAN.md", "docs/demo/DEMO_REPORT.md", "scripts/new-job.sh"]) {
      expect(existsSync(join(root, path)), path).toBe(true);
    }
  });
});
