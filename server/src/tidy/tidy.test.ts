import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCsvDocument } from "../csv/parseCsv";
import type { FieldId } from "../mapping/types";
import { computeTidyEdits, previewTidyUps, suggestTidyUps, TIDY_FIELDS, tidySpaces, TidyChoiceError } from "./tidy";

const doc = (csv: string) => parseCsvDocument(csv);
const sampleFile = (name: string) => readFileSync(join(__dirname, "../../../sample-data", name), "utf8");
const gadgetsMapping: (FieldId | null)[] = ["sku", "productName", "brand", "category", "price", "storage", "condition", "warranty", "stock", "description"];
const reviewMapping: (FieldId | null)[] = ["sku", "productName", "brand", "model", "category", "price", "storage", "condition", "warranty", "stock", "description"];
const none = { spaces: [] as string[], spelling: [] as string[] };

describe("tidySpaces", () => {
  it("trims and collapses spaces, and leaves blank cells alone", () => {
    expect(tidySpaces("productName", "  Redmi   12 ")).toBe("Redmi 12");
    expect(tidySpaces("brand", "\u00A0Apple\u00A0")).toBe("Apple");
    expect(tidySpaces("brand", "   ")).toBe("   ");
  });

  it("keeps line breaks in descriptions", () => {
    expect(tidySpaces("description", "Line one  has  gaps \n  second line  ")).toBe("Line one has gaps\nsecond line");
  });
});

describe("suggestTidyUps: messy-gadgets.csv", () => {
  const report = suggestTidyUps(doc(sampleFile("messy-gadgets.csv")), gadgetsMapping);

  it("suggests only spelling matches for brand, category and storage, and no space fixes", () => {
    expect(report.rowsChecked).toBe(14);
    expect(report.rowsSkipped).toBe(2);
    expect(report.spaces).toEqual([]);
    expect(report.spelling.map((s) => [s.id, s.target, s.changeCount])).toEqual([
      ["brand.0", "Apple", 1],
      ["brand.1", "Samsung", 1],
      ["category.0", "Phones", 1],
      ["storage.0", "128GB", 1],
    ]);
  });

  it("never offers condition, model, price, SKU, warranty or stock", () => {
    const fields = new Set(report.spelling.map((s) => s.fieldId));
    for (const forbidden of ["condition", "model", "price", "sku", "warranty", "stock"] as FieldId[]) {
      expect(fields.has(forbidden)).toBe(false);
      expect(TIDY_FIELDS).not.toContain(forbidden);
    }
  });

  it("shows every spelling in use so the person can see what they are accepting", () => {
    const apple = report.spelling[0];
    expect(apple.variants).toEqual([{ value: "Apple", count: 3 }, { value: "apple", count: 1 }]);
  });
});

describe("previewTidyUps: messy-gadgets.csv", () => {
  const document = doc(sampleFile("messy-gadgets.csv"));

  it("changes nothing until something is chosen", () => {
    const preview = previewTidyUps(document, gadgetsMapping, none);
    expect(preview).toEqual({ changedCells: 0, changedRows: 0, changes: [] });
  });

  it("shows exactly the four spelling changes when all are chosen", () => {
    const all = { spaces: [], spelling: ["brand.0", "brand.1", "category.0", "storage.0"] };
    const preview = previewTidyUps(document, gadgetsMapping, all);
    expect(preview.changedCells).toBe(4);
    expect(preview.changedRows).toBe(2);
    expect(preview.changes.map((c) => [c.row, c.fieldId, c.before, c.after])).toEqual([
      [3, "brand", "apple", "Apple"],
      [3, "category", "phones", "Phones"],
      [3, "storage", "128gb", "128GB"],
      [5, "brand", "SAMSUNG", "Samsung"],
    ]);
  });

  it("applies only the groups that were chosen", () => {
    const preview = previewTidyUps(document, gadgetsMapping, { spaces: [], spelling: ["brand.0"] });
    expect(preview.changes.map((c) => [c.row, c.fieldId])).toEqual([[3, "brand"]]);
  });

  it("never changes condition even when every tidy-up is chosen", () => {
    const all = { spaces: [...TIDY_FIELDS], spelling: ["brand.0", "brand.1", "category.0", "storage.0"] };
    const preview = previewTidyUps(document, gadgetsMapping, all);
    expect(preview.changes.every((c) => (TIDY_FIELDS as string[]).includes(c.fieldId))).toBe(true);
    expect(preview.changes.some((c) => c.row === 3 && c.fieldId === ("condition" as FieldId))).toBe(false);
  });
});

describe("suggestTidyUps and previewTidyUps: review-test.csv", () => {
  const document = doc(sampleFile("review-test.csv"));

  it("suggests the space fix and two spelling matches, but leaves the model number alone", () => {
    const report = suggestTidyUps(document, reviewMapping);
    expect(report.spaces).toEqual([
      { fieldId: "productName", label: "Product name", count: 1, examples: [{ row: 4, before: "  Redmi 12 ", after: "Redmi 12" }] },
    ]);
    expect(report.spelling.map((s) => [s.id, s.target])).toEqual([["brand.0", "Samsung"], ["storage.0", "64GB"]]);
  });

  it("previews three changes and keeps sm-a145f exactly as written", () => {
    const preview = previewTidyUps(document, reviewMapping, { spaces: ["productName"], spelling: ["brand.0", "storage.0"] });
    expect(preview.changedCells).toBe(3);
    expect(preview.changes.map((c) => [c.row, c.fieldId, c.after])).toEqual([
      [3, "brand", "Samsung"],
      [3, "storage", "64GB"],
      [4, "productName", "Redmi 12"],
    ]);
    expect(preview.changes.some((c) => c.fieldId === "model")).toBe(false);
  });
});

describe("previewTidyUps: how fixes combine", () => {
  const csv = "Name,Brand\nA, apple \nB,Apple\nC,Apple\n";
  const mapping: (FieldId | null)[] = ["productName", "brand"];

  it("records which kind of fix produced each change", () => {
    const run = (choices: { spaces: string[]; spelling: string[] }) => previewTidyUps(doc(csv), mapping, choices).changes[0];
    expect(run({ spaces: ["brand"], spelling: [] })).toMatchObject({ before: " apple ", after: "apple", kinds: ["spaces"] });
    expect(run({ spaces: [], spelling: ["brand.0"] })).toMatchObject({ after: "Apple", kinds: ["spelling"] });
    expect(run({ spaces: ["brand"], spelling: ["brand.0"] })).toMatchObject({ after: "Apple", kinds: ["spaces", "spelling"] });
  });

  it("keeps the original text in 'before' and never touches other cells", () => {
    const preview = previewTidyUps(doc(csv), mapping, { spaces: ["brand"], spelling: ["brand.0"] });
    expect(preview.changedCells).toBe(1);
    expect(preview.changes[0].before).toBe(" apple ");
  });
});

describe("tidy-ups: safety and edge cases", () => {
  it("never offers to tidy SKU, model, price, condition, warranty or stock, even when they have extra spaces", () => {
    const csv = "SKU,Name,Model,Price,Condition,Warranty,Stock\n A1 ,Phone, sm-a1 , 100 , uk used ,  3 months , 5 \n";
    const report = suggestTidyUps(doc(csv), ["sku", "productName", "model", "price", "condition", "warranty", "stock"]);
    expect(report.spaces).toEqual([]);
    expect(report.spelling).toEqual([]);
  });

  it("rejects choices outside the safe fields or groups that do not exist", () => {
    const document = doc("Name,Price\nA,1\n");
    expect(() => previewTidyUps(document, ["productName", "price"], { spaces: ["price"], spelling: [] })).toThrow(TidyChoiceError);
    expect(() => previewTidyUps(document, ["productName", "price"], { spaces: [], spelling: ["brand.9"] })).toThrow(TidyChoiceError);
  });

  it("keeps line breaks in descriptions while tidying spaces", () => {
    const document = doc('Name,Description\nA,"Line one  has  gaps \n  second line  "\n');
    const preview = previewTidyUps(document, ["productName", "description"], { spaces: ["description"], spelling: [] });
    expect(preview.changes[0].after).toBe("Line one has gaps\nsecond line");
  });

  it("skips shifted rows and leaves blank cells alone", () => {
    const report = suggestTidyUps(doc("Name,Brand\nA,apple,EXTRA\nB,   \nC,Apple\nD,apple\n"), ["productName", "brand"]);
    expect(report.rowsSkipped).toBe(1);
    expect(report.spaces).toEqual([]); // the blank-looking cell is not an "extra spaces" problem
    expect(report.spelling[0].changeCount).toBe(1);
  });

  it("caps listed changes but counts every one", () => {
    const rows = Array.from({ length: 300 }, (_, i) => `P${i}, X `).join("\n");
    const preview = previewTidyUps(doc(`Name,Brand\n${rows}\n`), ["productName", "brand"], { spaces: ["brand"], spelling: [] });
    expect(preview.changedCells).toBe(300);
    expect(preview.changes).toHaveLength(200);
  });
});

describe("computeTidyEdits", () => {
  it("keeps the full text while the preview shortens it for display", () => {
    const long = "x".repeat(200);
    const document = doc(`Name,Description\nA,"  ${long}"\n`);
    const choices = { spaces: ["description"], spelling: [] };
    const edits = computeTidyEdits(document, ["productName", "description"], choices);
    expect(edits).toHaveLength(1);
    expect(edits[0].after).toBe(long);
    expect(edits[0].before).toBe(`  ${long}`);
    expect(previewTidyUps(document, ["productName", "description"], choices).changes[0].after).toHaveLength(121);
  });
});
