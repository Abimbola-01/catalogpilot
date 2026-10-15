import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCsvDocument } from "../csv/parseCsv";
import type { FieldId } from "../mapping/types";
import { reviewCatalogue } from "./review";

const run = (csv: string, mapping: (FieldId | null)[]) => reviewCatalogue(parseCsvDocument(csv), mapping);
const sampleFile = (name: string) => readFileSync(join(__dirname, "../../../sample-data", name), "utf8");

const gadgetsMapping: (FieldId | null)[] = ["sku", "productName", "brand", "category", "price", "storage", "condition", "warranty", "stock", "description"];
const reviewMapping: (FieldId | null)[] = ["sku", "productName", "brand", "model", "category", "price", "storage", "condition", "warranty", "stock", "description"];

const missing = (report: ReturnType<typeof run>, field: FieldId) => report.missing.find((m) => m.fieldId === field);

describe("reviewCatalogue: messy-gadgets.csv", () => {
  const report = run(sampleFile("messy-gadgets.csv"), gadgetsMapping);

  it("skips the two misaligned rows", () => {
    expect(report.rowsChecked).toBe(14);
    expect(report.rowsSkipped).toBe(2);
  });

  it("counts blank cells per mapped field", () => {
    expect(missing(report, "brand")).toMatchObject({ count: 0, severity: "warning" });
    expect(missing(report, "condition")).toMatchObject({ count: 1, rows: [16], severity: "warning" });
    expect(missing(report, "storage")).toMatchObject({ count: 4, rows: [11, 12, 13, 16], severity: "info" });
    expect(missing(report, "warranty")).toMatchObject({ count: 4, rows: [5, 8, 9, 12] });
    expect(missing(report, "description")).toMatchObject({ count: 5, rows: [3, 5, 9, 16, 17] });
  });

  it("lists fields that have no column", () => {
    expect(report.notMapped.map((f) => f.fieldId)).toEqual(["model"]);
    expect(missing(report, "model")).toBeUndefined();
  });

  it("finds same-value-different-spelling groups and chooses nothing", () => {
    const groups = report.spellingGroups.map((g) => [g.fieldId, g.variants.map((v) => `${v.value}:${v.count}`)]);
    expect(groups).toEqual(
      expect.arrayContaining([
        ["brand", ["Apple:3", "apple:1"]],
        ["brand", ["Samsung:2", "SAMSUNG:1"]],
        ["category", ["Phones:5", "phones:1"]],
        ["condition", ["Brand new:6", "brand new:1"]],
        ["condition", ["UK used:2", "uk used:1"]],
        ["storage", ["128GB:3", "128gb:1"]],
      ]),
    );
    expect(report.spellingGroups).toHaveLength(6);
  });

  it("does not claim 'new' and 'Brand new' are the same, but shows both in the values used", () => {
    const condition = report.valueSummaries.find((s) => s.fieldId === "condition")!;
    const values = condition.values.map((v) => v.value);
    expect(values).toContain("new");
    expect(values).toContain("Brand new");
    expect(report.spellingGroups.some((g) => g.variants.some((v) => v.value === "new"))).toBe(false);
  });

  it("recognises all the sample condition wordings and finds no extra spaces", () => {
    expect(report.unrecognisedConditions).toEqual([]);
    expect(report.whitespace).toEqual([]);
  });
});

describe("reviewCatalogue: review-test.csv", () => {
  const report = run(sampleFile("review-test.csv"), reviewMapping);

  it("finds the expected missing values", () => {
    expect(report.rowsChecked).toBe(5);
    expect(missing(report, "brand")).toMatchObject({ count: 1, rows: [5] });
    expect(missing(report, "model")).toMatchObject({ count: 3, rows: [4, 5, 6] });
    expect(missing(report, "storage")).toMatchObject({ count: 1, rows: [6] });
    expect(missing(report, "warranty")).toMatchObject({ count: 2, rows: [4, 6] });
    expect(missing(report, "description")).toMatchObject({ count: 2, rows: [3, 5] });
    expect(report.notMapped).toEqual([]);
  });

  it("groups brand, model and storage variants", () => {
    const byField = Object.fromEntries(report.spellingGroups.map((g) => [g.fieldId, g.variants.map((v) => v.value)]));
    expect(byField.brand).toEqual(["Samsung", "samsung"]);
    expect(byField.model).toEqual(["SM-A145F", "sm-a145f"]);
    expect(byField.storage).toEqual(["64GB", "64 GB"]); // spaces ignored when grouping storage
    expect(report.spellingGroups).toHaveLength(3); // "Phones" vs "Phone" is not auto-grouped
  });

  it("flags unrecognised condition wording and extra spaces without changing them", () => {
    expect(report.unrecognisedConditions).toEqual([{ value: "Mint condition", count: 1, rows: [3] }]);
    expect(report.whitespace).toEqual([expect.objectContaining({ fieldId: "productName", count: 1, rows: [4] })]);
  });
});

describe("reviewCatalogue: edge cases", () => {
  it("skips misaligned rows entirely", () => {
    const report = run("Name,Brand\nA,Apple,EXTRA\nB,\nC,apple\n", ["productName", "brand"]);
    expect(report.rowsChecked).toBe(2);
    expect(report.rowsSkipped).toBe(1);
    expect(missing(report, "brand")?.count).toBe(1);
  });

  it("does not group values that merely differ in meaning", () => {
    const report = run("Name,Category\nA,Phone\nB,Phones\n", ["productName", "category"]);
    expect(report.spellingGroups).toEqual([]);
  });

  it("returns the original text of variants, never a 'corrected' one", () => {
    const report = run("Name,Brand\nA,SAMSUNG\nB,samsung\n", ["productName", "brand"]);
    expect(report.spellingGroups[0].variants.map((v) => v.value).sort()).toEqual(["SAMSUNG", "samsung"]);
  });

  it("caps listed rows but still counts every blank cell", () => {
    const rows = Array.from({ length: 50 }, (_, i) => `P${i},`).join("\n");
    const report = run(`Name,Brand\n${rows}\n`, ["productName", "brand"]);
    expect(missing(report, "brand")?.count).toBe(50);
    expect(missing(report, "brand")?.rows).toHaveLength(20);
  });

  it("treats whitespace-only cells as blank, not as extra-space problems", () => {
    const report = run("Name,Brand\nA,   \n", ["productName", "brand"]);
    expect(missing(report, "brand")?.count).toBe(1);
    expect(report.whitespace).toEqual([]);
  });
});
