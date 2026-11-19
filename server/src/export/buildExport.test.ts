import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { extractFacts } from "../content/facts";
import { createTemplateProvider } from "../content/templateProvider";
import type { GeneratedContent } from "../content/types";
import { parseCsvDocument } from "../csv/parseCsv";
import type { FieldId } from "../mapping/types";
import { buildExport, ExportInputError } from "./buildExport";
import type { ExportReview } from "./types";

const messy = readFileSync(join(__dirname, "../../../sample-data/messy-gadgets.csv"), "utf8");
const gadgets: (FieldId | null)[] = ["sku", "productName", "brand", "category", "price", "storage", "condition", "warranty", "stock", "description"];
const allSpelling = { spaces: [] as string[], spelling: ["brand.0", "brand.1", "category.0", "storage.0"] };
const noTidy = { spaces: [] as string[], spelling: [] as string[] };
const BOM = "\uFEFF";
const strip = (text: string) => (text.startsWith(BOM) ? text.slice(1) : text);

async function draftFor(doc: ReturnType<typeof parseCsvDocument>, rowNumber: number): Promise<GeneratedContent> {
  const row = doc.rows.find((r) => r.rowNumber === rowNumber)!;
  const { reference: _reference, ...input } = extractFacts(row.cells, gadgets);
  return createTemplateProvider().generate(input, { whatsappCaption: false });
}
const content = (over: Partial<GeneratedContent> = {}): GeneratedContent => ({
  title: "Phone", description: "Phone.", seoTitle: "Phone", metaDescription: "Phone.", whatsappCaption: "", ...over,
});
const approve = (row: number, c: GeneratedContent, writtenBy = "Template draft (no AI)"): ExportReview => ({ row, status: "approved", writtenBy, content: c });
const parseOut = (text: string) => parseCsvDocument(strip(text));

describe("buildExport: messy-gadgets.csv", async () => {
  const doc = parseCsvDocument(messy);
  const reviews: ExportReview[] = [
    approve(2, await draftFor(doc, 2)),
    { row: 3, status: "rejected" },
    { row: 4, status: "pending" },
  ];
  const result = buildExport(doc, gadgets, { tidy: allSpelling, reviews });
  const catalogue = parseOut(result.catalogueCsv);

  it("summarises what was exported, excluded and decided", () => {
    expect(result.summary).toMatchObject({
      totalRows: 16, exportedRows: 14, excludedRows: 2, blockedRows: 0,
      approved: 1, rejected: 1, pending: 1, noDraft: 11, approvedWithWarnings: 0, duplicateGroups: 3, missingPrices: 2, tidiedCells: 4, reportErrors: 2,
    });
  });

  it("includes a delivery note built from the same numbers", () => {
    expect(result.deliveryNote).toContain("Products checked: 16. In the catalogue file: 14. Left out: 2");
    expect(result.deliveryNote).toContain("New text approved for 1 product. The other 13 have no new text in this file.");
    expect(result.deliveryNote).toContain("Products with no price: 2.");
    expect(result.deliveryNote).toContain("Hello there,");
  });

  it("starts both files with a byte-order mark so Excel shows the naira sign", () => {
    expect(result.catalogueCsv.charCodeAt(0)).toBe(0xfeff);
    expect(result.reportCsv.charCodeAt(0)).toBe(0xfeff);
    expect(result.catalogueCsv).toContain("\u20A6585,000");
  });

  it("keeps every original column exactly as uploaded and adds cp_ columns after them", () => {
    expect(catalogue.headers.slice(0, 10)).toEqual(doc.headers);
    expect(catalogue.headers.slice(10)).toEqual([
      "cp_status", "cp_title", "cp_description", "cp_seo_title", "cp_meta_description", "cp_written_by", "cp_checks",
      "cp_tidied_brand", "cp_tidied_category", "cp_tidied_storage",
    ]);
    const originals = doc.rows.filter((r) => r.cells.length === 10);
    expect(catalogue.rows).toHaveLength(14);
    catalogue.rows.forEach((row, index) => expect(row.cells.slice(0, 10)).toEqual(originals[index].cells));
  });

  it("leaves out the two shifted rows and lists them as errors in the report", () => {
    const rowsInFile = catalogue.rows.map((r) => r.cells[0]);
    expect(rowsInFile).not.toContain("DELL-L5420");
    expect(rowsInFile).not.toContain("OPP-A58");
    const report = parseOut(result.reportCsv);
    const errors = report.rows.filter((r) => r.cells[0] === "error");
    expect(errors.map((r) => r.cells[2])).toEqual(["10", "15"]);
    expect(errors[0].cells[4]).toContain("NOT in the exported catalogue");
  });

  it("includes generated text only for the approved product", () => {
    const col = (name: string) => catalogue.headers.indexOf(name);
    const [approved, rejected, pending, ...rest] = catalogue.rows;
    expect(approved.cells[col("cp_status")]).toBe("approved");
    expect(approved.cells[col("cp_title")]).toBe("Apple iphone 13 128gb black (UK used)");
    expect(approved.cells[col("cp_checks")]).toBe("OK");
    expect(approved.cells[col("cp_written_by")]).toBe("Template draft (no AI)");
    expect(rejected.cells[col("cp_status")]).toBe("rejected");
    expect(pending.cells[col("cp_status")]).toBe("needs_review");
    for (const row of [rejected, pending, ...rest]) {
      expect(row.cells[col("cp_title")]).toBe("");
      expect(row.cells[col("cp_description")]).toBe("");
    }
    expect(rest.every((r) => r.cells[col("cp_status")] === "no_draft")).toBe(true);
  });

  it("puts accepted tidy-ups in separate columns and never changes the original column", () => {
    const col = (name: string) => catalogue.headers.indexOf(name);
    const row3 = catalogue.rows[1];
    expect(row3.cells[2]).toBe("apple"); // original Brand column unchanged
    expect(row3.cells[col("cp_tidied_brand")]).toBe("Apple");
    expect(row3.cells[col("cp_tidied_category")]).toBe("Phones");
    expect(row3.cells[col("cp_tidied_storage")]).toBe("128GB");
    expect(catalogue.rows[0].cells[col("cp_tidied_brand")]).toBe("Apple"); // unchanged rows carry their original value
    expect(catalogue.rows[3].cells[col("cp_tidied_brand")]).toBe("Samsung"); // SAMSUNG -> Samsung (row 5)
  });

  it("writes a sorted, row-by-row report covering price, duplicates, spelling, tidy-ups and content", () => {
    const report = parseOut(result.reportCsv);
    expect(report.headers).toEqual(["Severity", "Area", "Row", "Column", "Problem", "Value in your file"]);
    const severities = report.rows.map((r) => r.cells[0]);
    expect(severities).toEqual([...severities].sort((a, b) => ["error", "warning", "info"].indexOf(a) - ["error", "warning", "info"].indexOf(b)));
    const find = (area: string) => report.rows.filter((r) => r.cells[1] === area);
    expect(find("Price").map((r) => r.cells[2])).toEqual(["5", "7"]);
    expect(find("Possible duplicate").map((r) => r.cells[2]).sort()).toEqual(["2", "3", "4", "5", "8", "9"]);
    expect(find("Spelling").some((r) => r.cells[2] === "3" && r.cells[5] === "apple")).toBe(true);
    expect(find("Tidy-up applied")).toHaveLength(4);
    expect(find("Tidy-up applied").some((r) => r.cells[2] === "3" && r.cells[5] === "apple -> Apple")).toBe(true);
    expect(find("Content").some((r) => r.cells[2] === "3" && r.cells[4].includes("rejected"))).toBe(true);
    expect(find("Content").some((r) => r.cells[2] === "4" && r.cells[4].includes("not approved yet"))).toBe(true);
    expect(find("Content").some((r) => r.cells[4].includes("No content was written"))).toBe(true);
    expect(find("Missing information").some((r) => r.cells[2] === "16" && r.cells[3] === "Condition")).toBe(true);
    expect(find("Excel safety")).toHaveLength(0);
  });
});

describe("buildExport: safety rules", () => {
  it("never alters original cells, even ones that look like formulas, and flags them in the report", () => {
    const csv = 'Name,Notes\n"=HYPERLINK(""http://x"")",ok\nPhone,@home\n';
    const doc = parseCsvDocument(csv);
    const result = buildExport(doc, ["productName", null], { tidy: noTidy, reviews: [] });
    const out = parseOut(result.catalogueCsv);
    expect(out.rows[0].cells[0]).toBe('=HYPERLINK("http://x")');
    expect(out.rows[1].cells[1]).toBe("@home");
    const flagged = parseOut(result.reportCsv).rows.filter((r) => r.cells[1] === "Excel safety");
    expect(flagged.map((r) => [r.cells[2], r.cells[3]])).toEqual([["2", "Name"], ["3", "Notes"]]);
    expect(result.reportCsv).toContain("'=HYPERLINK"); // the report's own copy is neutralised
  });

  it("neutralises formulas in text CatalogPilot writes, but not ordinary text", () => {
    const doc = parseCsvDocument("Name\nPhone\nTablet\n");
    const result = buildExport(doc, ["productName"], {
      tidy: noTidy,
      reviews: [approve(2, content({ title: "=SUM(1+1)", description: "+1 phone", seoTitle: "-x", metaDescription: "@me" })), approve(3, content({ title: "Tablet" }))],
    });
    const out = parseOut(result.catalogueCsv);
    expect(out.rows[0].cells.slice(2, 6)).toEqual(["'=SUM(1+1)", "'+1 phone", "'-x", "'@me"]);
    expect(out.rows[1].cells[2]).toBe("Tablet");
  });

  it("re-checks approved text against the file's own data and reports remaining warnings", () => {
    const doc = parseCsvDocument("Name,Brand\nPhone X,Acme\n");
    const result = buildExport(doc, ["productName", "brand"], { tidy: noTidy, reviews: [approve(2, content({ description: "Now with 5G and a 6.7 inch screen." }))] });
    const out = parseOut(result.catalogueCsv);
    expect(out.rows[0].cells[out.headers.indexOf("cp_checks")]).toContain("not in your data");
    expect(result.summary.approvedWithWarnings).toBe(1);
    expect(parseOut(result.reportCsv).rows.some((r) => r.cells[1] === "Content" && r.cells[0] === "warning")).toBe(true);
  });

  it("refuses approved text that is missing or incomplete, and reviews for rows that cannot have content", () => {
    const doc = parseCsvDocument("Name\nPhone\n\nTablet,EXTRA\n");
    const run = (reviews: ExportReview[]) => () => buildExport(doc, ["productName"], { tidy: noTidy, reviews });
    expect(run([{ row: 2, status: "approved" }])).toThrow(ExportInputError);
    expect(run([approve(2, content({ title: "  " }))])).toThrow(ExportInputError);
    expect(run([{ row: 99, status: "rejected" }])).toThrow(ExportInputError);
    expect(run([{ row: 4, status: "rejected" }])).toThrow(ExportInputError); // shifted row
    expect(run([{ row: 2, status: "pending" }])).not.toThrow();
  });

  it("marks rows with no product name as blocked and exports them without content", () => {
    const doc = parseCsvDocument("SKU,Name\nA1,\nA2,Phone\n");
    const result = buildExport(doc, ["sku", "productName"], { tidy: noTidy, reviews: [approve(3, content())] });
    const out = parseOut(result.catalogueCsv);
    expect(out.rows[0].cells[out.headers.indexOf("cp_status")]).toBe("blocked");
    expect(result.summary).toMatchObject({ blockedRows: 1, approved: 1, exportedRows: 2 });
  });

  it("picks a new name when a cp_ column already exists in the file", () => {
    const doc = parseCsvDocument("cp_status,Name\nx,Phone\n");
    const out = parseOut(buildExport(doc, [null, "productName"], { tidy: noTidy, reviews: [] }).catalogueCsv);
    expect(out.headers.slice(0, 3)).toEqual(["cp_status", "Name", "cp_status_2"]);
  });

  it("adds a WhatsApp caption column only when an approved product has a caption", () => {
    const doc = parseCsvDocument("Name\nPhone\n");
    const without = parseOut(buildExport(doc, ["productName"], { tidy: noTidy, reviews: [approve(2, content())] }).catalogueCsv);
    const withCaption = parseOut(buildExport(doc, ["productName"], { tidy: noTidy, reviews: [approve(2, content({ whatsappCaption: "Phone\nSend us a message." }))] }).catalogueCsv);
    expect(without.headers).not.toContain("cp_whatsapp_caption");
    expect(withCaption.headers).toContain("cp_whatsapp_caption");
  });

  it("round-trips awkward original cells exactly (commas, quotes, line breaks, leading and trailing spaces)", () => {
    const csv = 'Name,Description\n" Phone, X ","Line one\nLine ""two"" "\n';
    const doc = parseCsvDocument(csv);
    const out = parseOut(buildExport(doc, ["productName", "description"], { tidy: noTidy, reviews: [] }).catalogueCsv);
    expect(out.rows[0].cells.slice(0, 2)).toEqual([" Phone, X ", 'Line one\nLine "two" ']);
  });

  it("exports full text for tidy-ups, not the shortened preview", () => {
    const long = "x".repeat(200);
    const doc = parseCsvDocument(`Name,Description\nPhone,"  ${long}"\n`);
    const out = parseOut(buildExport(doc, ["productName", "description"], { tidy: { spaces: ["description"], spelling: [] }, reviews: [] }).catalogueCsv);
    expect(out.rows[0].cells[out.headers.indexOf("cp_tidied_description")]).toBe(long);
  });

  it("builds a full export for 5,000 rows quickly", () => {
    const rows = Array.from({ length: 5000 }, (_, i) => `Phone Model ${i} Series ${i % 50}`).join("\n");
    const started = Date.now();
    const result = buildExport(parseCsvDocument(`Name\n${rows}\n`), ["productName"], { tidy: noTidy, reviews: [] });
    expect(result.summary.exportedRows).toBe(5000);
    expect(Date.now() - started).toBeLessThan(8000);
  }, 20000);
});
