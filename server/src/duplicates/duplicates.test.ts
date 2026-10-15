import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCsvDocument } from "../csv/parseCsv";
import type { FieldId } from "../mapping/types";
import { findDuplicateCandidates, MAX_GROUPS_RETURNED } from "./duplicates";

const run = (csv: string, mapping: (FieldId | null)[]) => findDuplicateCandidates(parseCsvDocument(csv), mapping);
const sampleFile = (name: string) => readFileSync(join(__dirname, "../../../sample-data", name), "utf8");
const rowsOf = (report: ReturnType<typeof run>) => report.groups.map((g) => g.rows.map((r) => r.rowNumber));

describe("findDuplicateCandidates: messy-gadgets.csv", () => {
  const report = run(sampleFile("messy-gadgets.csv"), ["sku", "productName", "brand", "category", "price", "storage", "condition", "warranty", "stock", "description"]);

  it("finds the two exact repeats and the one possible duplicate, strongest first", () => {
    expect(report.rowsChecked).toBe(14);
    expect(report.rowsSkipped).toBe(2);
    expect(report.groupCount).toBe(3);
    expect(report.rowsInGroups).toBe(6);
    expect(rowsOf(report)).toEqual([[2, 3], [8, 9], [4, 5]]);
    expect(report.groups.map((g) => g.confidence)).toEqual(["exact", "exact", "possible"]);
  });

  it("explains the possible duplicate and notes the different condition wording", () => {
    const possible = report.groups[2];
    expect(possible.reasons).toEqual(["Similar titles"]);
    expect(possible.notes).toEqual(["Conditions differ: \u201CBrand new\u201D and \u201Cnew\u201D"]);
  });

  it("does not add notes when only capitalisation or price formatting differs", () => {
    expect(report.groups[0].notes).toEqual([]); // 585000 vs ₦585,000, UK used vs uk used
    expect(report.groups[1].notes).toEqual([]);
  });

  it("returns the original cell text for comparison", () => {
    expect(report.groups[0].rows[1].values.productName).toBe("IPHONE 13 128GB BLACK");
    expect(report.groups[0].rows[0].values.price).toBe("\u20A6585,000");
  });
});

describe("findDuplicateCandidates: duplicates-test.csv", () => {
  const report = run(sampleFile("duplicates-test.csv"), ["sku", "productName", "brand", "storage", "condition", "price"]);

  it("finds exactly the four expected groups", () => {
    expect(rowsOf(report)).toEqual([[2, 4], [11, 12], [5, 6], [9, 10]]);
    expect(report.groups.map((g) => g.confidence)).toEqual(["exact", "likely", "possible", "possible"]);
  });

  it("never groups the 256GB iPhone or the different Tecno models with anything", () => {
    const grouped = rowsOf(report).flat();
    for (const row of [3, 7, 8]) expect(grouped).not.toContain(row);
  });

  it("notes price and condition differences", () => {
    expect(report.groups[0].notes).toEqual(["Prices differ: 585000 and 595000"]);
    expect(report.groups[2].notes).toEqual([
      "Conditions differ: \u201CBrand new\u201D and \u201CUK used\u201D",
      "Prices differ: 150000 and 90000",
    ]);
    expect(report.groups[3].notes).toEqual(["Prices differ: 12000 and 13000"]);
  });

  it("treats a shared SKU as a likely duplicate even when the titles differ", () => {
    expect(report.groups[1].reasons).toEqual(["Same SKU"]);
  });
});

describe("findDuplicateCandidates: avoiding false positives", () => {
  it("does not group different storage sizes, model numbers or brands", () => {
    expect(run("Name,Storage\nPhone X,64GB\nPhone X,128GB\n", ["productName", "storage"]).groupCount).toBe(0);
    expect(run("Name,Model\nPhone X,A1\nPhone X,B2\n", ["productName", "model"]).groupCount).toBe(0);
    expect(run("Name,Brand\nCharger 20W,Anker\nCharger 20W,Baseus\n", ["productName", "brand"]).groupCount).toBe(0);
  });

  it("does not group titles whose numbers conflict, such as iPhone 12 and iPhone 13", () => {
    expect(run("Name\niPhone 13 128GB\niPhone 12 128GB\n", ["productName"]).groupCount).toBe(0);
  });

  it("does not group rows that merely share a common word", () => {
    expect(run("Name\nSamsung Galaxy Watch 7\nSamsung Galaxy A14 64GB\n", ["productName"]).groupCount).toBe(0);
  });

  it("treats an empty value as unknown, not as a conflict", () => {
    expect(run("Name,Storage\nPhone X,64GB\nPhone X,\n", ["productName", "storage"]).groupCount).toBe(1);
  });
});

describe("findDuplicateCandidates: matching behaviour", () => {
  it("ignores capitalisation, punctuation and unit spacing in titles", () => {
    const report = run('Name\nGalaxy A14 128 GB Black\n"galaxy a14, 128GB BLACK"\n', ["productName"]);
    expect(report.groups[0].confidence).toBe("exact");
    expect(report.groups[0].reasons).toEqual(["Same title"]);
  });

  it("puts three identical rows in one group", () => {
    const report = run("Name\nPhone X\nPhone X\nPhone X\n", ["productName"]);
    expect(report.groupCount).toBe(1);
    expect(report.groups[0].totalRows).toBe(3);
  });

  it("makes a group only as confident as its weakest link", () => {
    const report = run("Name\niPhone 13 128GB Black\niPhone 13 128GB Black\niPhone 13 128GB Black Dual SIM\n", ["productName"]);
    expect(report.groupCount).toBe(1);
    expect(report.groups[0].totalRows).toBe(3);
    expect(report.groups[0].confidence).toBe("possible");
  });

  it("skips shifted rows and rows with no product name", () => {
    const report = run("Name,Brand\nPhone X,A,EXTRA\nPhone X,A\n,A\nPhone X,A\n", ["productName", "brand"]);
    expect(report.rowsSkipped).toBe(2);
    expect(rowsOf(report)).toEqual([[3, 5]]);
  });

  it("works with only a product name mapped", () => {
    const report = run("Name\nPhone X\nPhone X\n", ["productName"]);
    expect(report.comparedFields).toEqual([]);
    expect(report.groupCount).toBe(1);
  });

  it("never alters the data it reports on", () => {
    const report = run("Name\n  Phone   X \nphone x\n", ["productName"]);
    expect(report.groups[0].rows.map((r) => r.values.productName)).toEqual(["  Phone   X ", "phone x"]);
  });
});

describe("findDuplicateCandidates: limits", () => {
  it("caps returned groups but counts all of them", () => {
    const rows = Array.from({ length: 150 }, (_, i) => `Item${i}\nItem${i}`).join("\n");
    const report = run(`Name\n${rows}\n`, ["productName"]);
    expect(report.groupCount).toBe(150);
    expect(report.groups).toHaveLength(MAX_GROUPS_RETURNED);
  });

  it("handles a very large set of identical rows without comparing every pair", () => {
    const report = run(`Name\n${Array(300).fill("Phone X").join("\n")}\n`, ["productName"]);
    expect(report.groupCount).toBe(1);
    expect(report.groups[0].totalRows).toBe(300);
    expect(report.groups[0].rows).toHaveLength(10);
  });

  it("completes on the maximum 5,000 rows", () => {
    const rows = Array.from({ length: 5000 }, (_, i) => `Phone Model ${i} Series ${i % 50}`).join("\n");
    const started = Date.now();
    const report = run(`Name\n${rows}\n`, ["productName"]);
    expect(report.rowsChecked).toBe(5000);
    expect(report.groupCount).toBe(0);
    expect(Date.now() - started).toBeLessThan(4000);
  });
});
