import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCsvDocument } from "../csv/parseCsv";
import type { FieldId } from "../mapping/types";
import { parsePrice } from "./parsePrice";
import { MAX_ISSUES_RETURNED, validateCatalogue } from "./validate";

const run = (csv: string, mapping: (FieldId | null)[]) => validateCatalogue(parseCsvDocument(csv), mapping);

describe("parsePrice", () => {
  it("accepts common Nigerian price formats", () => {
    expect(parsePrice("585000")).toBe(585000);
    expect(parsePrice("585,000")).toBe(585000);
    expect(parsePrice("₦585,000")).toBe(585000);
    expect(parsePrice("N585,000")).toBe(585000);
    expect(parsePrice("NGN 1,150,000")).toBe(1150000);
    expect(parsePrice(" ₦ 22,000.50 ")).toBe(22000.5);
    expect(parsePrice("0")).toBe(0);
  });

  it("rejects ambiguous, negative or non-numeric text", () => {
    for (const bad of ["", "   ", "abc", "1.150.000", "12,50", "1,00", "-5", "$100", "100k", "5 000", "₦"]) {
      expect(parsePrice(bad), bad).toBeNull();
    }
  });
});

describe("validateCatalogue", () => {
  it("reports exactly the known problems in the sample file", () => {
    const csv = readFileSync(join(__dirname, "../../../sample-data/messy-gadgets.csv"), "utf8");
    const report = run(csv, ["sku", "productName", "brand", "category", "price", "storage", "condition", "warranty", "stock", "description"]);
    expect(report.totalRows).toBe(16);
    expect(report.rowsBlocked).toBe(2); // rows 10 and 15 are misaligned
    expect(report.rowsNeedReview).toBe(2); // rows 5 and 7 have no price
    expect(report.rowsReady).toBe(12);
    const summary = report.issues.map((i) => [i.row, i.code]);
    expect(summary).toEqual(expect.arrayContaining([[5, "price_missing"], [7, "price_missing"], [10, "row_misaligned"], [15, "row_misaligned"]]));
    expect(report.totalIssueCount).toBe(4);
  });

  it("flags a missing product name as an error", () => {
    const report = run("Name,Price\n,100\nPhone,200\n", ["productName", "price"]);
    expect(report.rowsBlocked).toBe(1);
    expect(report.issues[0]).toMatchObject({ row: 2, code: "name_missing", severity: "error", column: 1, header: "Name" });
  });

  it("flags missing, unclear and zero prices as warnings and keeps the original text", () => {
    const report = run('Name,Price\nA,\nB,1.150.000\nC,0\nD,"₦585,000"\n', ["productName", "price"]);
    const codes = report.issues.map((i) => i.code);
    expect(codes).toEqual(["price_missing", "price_invalid", "price_zero"]);
    expect(report.issues[1].value).toBe("1.150.000");
    expect(report.rowsNeedReview).toBe(3);
    expect(report.rowsReady).toBe(1);
  });

  it("does not check prices when no column is mapped to price", () => {
    const report = run("Name,Cost\nA,\nB,abc\n", ["productName", null]);
    expect(report.totalIssueCount).toBe(0);
    expect(report.rowsReady).toBe(2);
  });

  it("flags repeated SKUs, ignoring case and spaces, but not blank SKUs", () => {
    const report = run("SKU,Name\nA1,One\n a1 ,Two\n,Three\n,Four\n", ["sku", "productName"]);
    const dup = report.issues.filter((i) => i.code === "sku_duplicate");
    expect(dup.map((i) => i.row)).toEqual([3]);
    expect(dup[0].message).toContain("row 2");
  });

  it("flags misaligned rows and skips their content checks", () => {
    const report = run("Name,Price\nA,100,EXTRA\nB\nC,200\n", ["productName", "price"]);
    expect(report.issues.map((i) => i.code)).toEqual(["row_misaligned", "row_misaligned"]);
    expect(report.rowsBlocked).toBe(2);
  });

  it("counts a row with an error and a warning once, as blocked", () => {
    const report = run("SKU,Name,Price\nA1,,\n", ["sku", "productName", "price"]);
    expect(report.totalIssueCount).toBe(2);
    expect(report.rowsBlocked).toBe(1);
    expect(report.rowsNeedReview).toBe(0);
    expect(report.rowsReady).toBe(0);
  });

  it("caps returned issues but still counts everything", () => {
    const rows = Array.from({ length: 600 }, () => ",1").join("\n");
    const report = run(`Name,Price\n${rows}\n`, ["productName", "price"]);
    expect(report.issues).toHaveLength(MAX_ISSUES_RETURNED);
    expect(report.totalIssueCount).toBe(600);
    expect(report.byCode[0]).toMatchObject({ code: "name_missing", count: 600 });
    expect(report.rowsBlocked).toBe(600);
  });

  it("skips entirely blank rows, as the upload preview does", () => {
    const report = run("Name,Price\n,\nPhone,100\n", ["productName", "price"]);
    expect(report.totalRows).toBe(1);
    expect(report.totalIssueCount).toBe(0);
  });

  it("never alters the data it reports on", () => {
    const report = run('Name,Price\n iphone 13 ,"  ₦585,000 "\n', ["productName", "price"]);
    expect(report.totalIssueCount).toBe(0);
    const csv = "Name,Price\nA,  abc  \n";
    expect(run(csv, ["productName", "price"]).issues[0].value).toBe("  abc  ");
  });
});
