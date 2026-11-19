import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCsvDocument } from "../csv/parseCsv";
import { generateSample } from "./generateSample";

const root = join(__dirname, "../../..");
const files = generateSample();
const strip = (text: string) => (text.startsWith("\uFEFF") ? text.slice(1) : text);

describe("generateSample", () => {
  it("produces the five sample files", () => {
    expect(files.map((f) => f.path)).toEqual([
      "sample-output/README.md",
      "sample-output/BEFORE_AFTER.md",
      "sample-output/messy-gadgets/catalogpilot-catalogue.csv",
      "sample-output/messy-gadgets/catalogpilot-validation-report.csv",
      "sample-output/messy-gadgets/delivery-note.txt",
    ]);
  });

  it("matches the files committed in sample-output/ (run `npm run sample` if this fails)", () => {
    for (const file of files) {
      const committed = readFileSync(join(root, file.path), "utf8");
      expect(committed, file.path).toBe(file.content);
    }
  });

  it("only exports text a person approved, and every approved text passed the safeguards", () => {
    const catalogue = parseCsvDocument(strip(files[2].content));
    const col = (name: string) => catalogue.headers.indexOf(name);
    const statuses = catalogue.rows.map((r) => r.cells[col("cp_status")]);
    expect(statuses.filter((s) => s === "approved")).toHaveLength(11);
    expect(statuses.filter((s) => s === "rejected")).toHaveLength(2);
    expect(statuses.filter((s) => s === "needs_review")).toHaveLength(1);
    for (const row of catalogue.rows) {
      const approved = row.cells[col("cp_status")] === "approved";
      expect(row.cells[col("cp_checks")] === "OK", `row ${row.rowNumber}`).toBe(approved);
      expect(row.cells[col("cp_title")] !== "", `row ${row.rowNumber}`).toBe(approved);
    }
  });

  it("keeps the customer's original columns unchanged in the sample", () => {
    const original = parseCsvDocument(readFileSync(join(root, "sample-data/messy-gadgets.csv"), "utf8"));
    const catalogue = parseCsvDocument(strip(files[2].content));
    expect(catalogue.headers.slice(0, 10)).toEqual(original.headers);
    const aligned = original.rows.filter((r) => r.cells.length === 10);
    catalogue.rows.forEach((row, index) => expect(row.cells.slice(0, 10)).toEqual(aligned[index].cells));
  });

  it("labels the data as synthetic and uses obvious placeholders in the delivery note", () => {
    expect(files[0].content).toMatch(/synthetic/i);
    expect(files[1].content).toMatch(/Made-up data/);
    expect(files[4].content).toContain("[Your name]");
    expect(files[4].content).toContain("https://example.com/feedback");
    expect(files[4].content).not.toMatch(/\b0[789]\d{9}\b|@/);
  });
});
