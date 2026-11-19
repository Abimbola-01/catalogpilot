import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { extractFacts } from "../content/facts";
import { checkContent } from "../content/safeguards";
import type { GeneratedContent } from "../content/types";
import { parseCsvDocument } from "../csv/parseCsv";
import { findDuplicateCandidates } from "../duplicates/duplicates";
import { buildExport } from "../export/buildExport";
import type { ExportReview } from "../export/types";
import type { FieldId } from "../mapping/types";
import { reviewCatalogue } from "../review/review";
import { validateCatalogue } from "../validation/validate";

/**
 * Builds the sample deliverable shown to prospective customers. It runs the REAL export code on the synthetic file
 * `sample-data/messy-gadgets.csv` (made-up products), so the sample can never claim more than the tool does.
 * Run it with `npm run sample`. A test fails if the committed files in `sample-output/` are out of date.
 */

const MAPPING: (FieldId | null)[] = ["sku", "productName", "brand", "category", "price", "storage", "condition", "warranty", "stock", "description"];
const TIDY = { spaces: [] as string[], spelling: ["brand.0", "brand.1", "category.0", "storage.0"] };
const WRITTEN_BY = "Edited by hand (template draft, improved by a person)";
const ORDER_LINE = "Message us to order.";

/** Texts a person wrote for the sample. They use ONLY facts already in the file; the script refuses any that the safeguards flag. */
const pack = (title: string, description: string, meta: string, seoTitle = title): GeneratedContent => ({
  title, description, seoTitle, metaDescription: meta, whatsappCaption: "",
});
const EDITED: Record<number, GeneratedContent> = {
  2: pack("Apple iPhone 13 128GB Black (UK Used)", "Apple iPhone 13 in black with 128GB of storage. Condition: UK used and clean. Comes with a 3 months warranty.", `Apple iPhone 13 128GB in black, UK used and clean, with a 3 months warranty. ${ORDER_LINE}`),
  4: pack("Samsung Galaxy A14 4/64GB (Brand New)", "Samsung Galaxy A14 with 4/64GB. Condition: brand new. Dual SIM. Comes with a 12 months warranty.", `Brand new Samsung Galaxy A14 4/64GB, dual SIM, with a 12 months warranty. ${ORDER_LINE}`),
  6: pack("Tecno Spark 10 Pro 256GB (Brand New)", "Tecno Spark 10 Pro with 256GB of storage. Condition: brand new. Fast charging. Comes with a 12 months warranty.", `Brand new Tecno Spark 10 Pro 256GB with fast charging and a 12 months warranty. ${ORDER_LINE}`),
  7: pack("Infinix Hot 30i 128GB (Brand New)", "Infinix Hot 30i with 128GB of storage. Condition: brand new. Great battery. Comes with a 12 months warranty.", `Brand new Infinix Hot 30i 128GB with a great battery and a 12 months warranty. ${ORDER_LINE}`),
  8: pack("HP 15s Laptop i5 8GB 512GB SSD (Fairly Used)", "HP 15s laptop (i5, 8GB, 512GB SSD). Condition: fairly used. Good for office work.", `HP 15s laptop (i5, 8GB, 512GB SSD), fairly used and good for office work. ${ORDER_LINE}`),
  11: pack("Apple AirPods Pro 2 (Brand New)", "Apple AirPods Pro 2 with active noise cancellation. Condition: brand new. Comes with a 12 months warranty.", `Brand new Apple AirPods Pro 2 with active noise cancellation and a 12 months warranty. ${ORDER_LINE}`),
  12: pack("Anker PowerCore 10000mAh Portable Charger, Black (Brand New)", "Anker PowerCore 10000mAh portable charger in black. Condition: brand new.", `Brand new Anker PowerCore 10000mAh portable charger in black. ${ORDER_LINE}`, "Anker PowerCore 10000mAh Charger, Black (Brand New)"),
  13: pack("JBL Flip 6 Speaker (Brand New)", "JBL Flip 6 speaker. Condition: brand new. Waterproof. Comes with a 12 months warranty.", `Brand new JBL Flip 6 speaker, waterproof, with a 12 months warranty. ${ORDER_LINE}`),
  16: pack("Samsung Galaxy Watch 7", "Samsung Galaxy Watch 7 from the wearables category. Comes with a 12 months warranty.", `Samsung Galaxy Watch 7 with a 12 months warranty. ${ORDER_LINE}`),
  17: pack("Xiaomi Redmi Note 12 128GB (Brand New)", "Xiaomi Redmi Note 12 with 128GB of storage. Condition: brand new. Comes with a 12 months warranty.", `Brand new Xiaomi Redmi Note 12 128GB with a 12 months warranty. ${ORDER_LINE}`),
  18: pack("Apple MacBook Air M1 13in 256GB SSD (UK Used)", "Apple MacBook Air M1, 13in, 256GB SSD, in space grey. Condition: UK used. Comes with a 3 months warranty.", `Apple MacBook Air M1 13in 256GB SSD in space grey, UK used, with a 3 months warranty. ${ORDER_LINE}`),
};
/** Duplicates are left for the customer to decide; row 5 is a possible duplicate with different condition wording. */
const REJECTED_AS_DUPLICATE = [3, 9];
const LEFT_FOR_CUSTOMER = [5];

export interface SampleFile {
  /** Path from the repository root. */
  path: string;
  content: string;
}

const escapeCell = (value: string) => value.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
const strip = (text: string) => (text.startsWith("\uFEFF") ? text.slice(1) : text);
const rowsText = (rows: number[]) => (rows.length === 0 ? "none" : rows.join(", "));

export function generateSample(sampleDataDir = join(__dirname, "../../../sample-data")): SampleFile[] {
  const csv = readFileSync(join(sampleDataDir, "messy-gadgets.csv"), "utf8");
  const doc = parseCsvDocument(csv);

  const reviews: ExportReview[] = [];
  for (const [rowText, content] of Object.entries(EDITED)) {
    const row = Number(rowText);
    const cells = doc.rows.find((r) => r.rowNumber === row)!.cells;
    const flags = checkContent(extractFacts(cells, MAPPING), content);
    if (flags.length > 0) throw new Error(`The sample text for row ${row} has warnings: ${flags.map((f) => f.message).join(" | ")}`);
    reviews.push({ row, status: "approved", writtenBy: WRITTEN_BY, content });
  }
  for (const row of REJECTED_AS_DUPLICATE) reviews.push({ row, status: "rejected" });
  for (const row of LEFT_FOR_CUSTOMER) reviews.push({ row, status: "pending" });
  reviews.sort((a, b) => a.row - b.row);

  const result = buildExport(doc, MAPPING, {
    tidy: TIDY,
    reviews,
    note: { customerName: "Example Store", packageName: "Nigeria Catalogue Cleanup (up to 100 products)", feedbackLink: "https://example.com/feedback" },
  });

  // ---- before and after, and what needs the customer's decision (read from the same checks the tool uses) ----
  const catalogue = parseCsvDocument(strip(result.catalogueCsv));
  const col = (name: string) => catalogue.headers.indexOf(name);
  const originalRows = doc.rows.filter((r) => r.cells.length === doc.headers.length);
  const table = originalRows.map((original, index) => {
    const exported = catalogue.rows[index].cells;
    return `| ${original.rowNumber} | ${escapeCell(original.cells[1])} | ${escapeCell(exported[col("cp_title")]) || "-"} | ${exported[col("cp_status")]} |`;
  });

  const report = parseCsvDocument(strip(result.reportCsv));
  const grouped = new Map<string, number>();
  for (const row of report.rows) {
    const key = `${row.cells[0]} | ${row.cells[1]}`;
    grouped.set(key, (grouped.get(key) ?? 0) + 1);
  }
  const reportTable = [...grouped.entries()].map(([key, n]) => `| ${key.split(" | ")[0]} | ${key.split(" | ")[1]} | ${n} |`);

  const validation = validateCatalogue(doc, MAPPING, { maxIssues: Number.POSITIVE_INFINITY });
  const rowsFor = (code: string) => validation.issues.filter((issue) => issue.code === code).map((issue) => issue.row);
  const duplicateGroups = findDuplicateCandidates(doc, MAPPING, { maxGroups: Number.POSITIVE_INFINITY, maxRowsPerGroup: Number.POSITIVE_INFINITY }).groups.map((g) => g.rows.map((r) => r.rowNumber));
  const missingCondition = reviewCatalogue(doc, MAPPING, { maxRowsListed: Number.POSITIVE_INFINITY }).missing.find((m) => m.fieldId === "condition")?.rows ?? [];

  const beforeAfter = `# Sample: before and after

> **Made-up data.** Every product here comes from \`sample-data/messy-gadgets.csv\`, which is synthetic (invented products, prices and warranty terms).
> This page is generated by \`npm run sample\`. Do not edit it by hand.

The titles in the "After" column were improved by a person from the facts already in the file, then checked by the tool and approved.
Nothing in the original columns was changed. Prices, stock, warranty and condition were not touched.

## Product names: before and after

| Row | In the file (before) | Approved title (after) | Status |
| --- | --- | --- | --- |
${table.join("\n")}

Statuses: \`approved\` = the new text is in the catalogue file. \`rejected\` / \`needs_review\` = no new text is exported until the customer decides.

## What the validation report found

${result.summary.reportErrors} errors, ${result.summary.reportWarnings} warnings and ${result.summary.reportNotes} notes in total.

| Severity | Area | Count |
| --- | --- | --- |
${reportTable.join("\n")}

## Items that need the customer's decision

- **Rows left out of the catalogue** (their cells looked shifted): ${rowsText(rowsFor("row_misaligned"))}.
- **Products with no price:** rows ${rowsText(rowsFor("price_missing"))}.
- **Possible duplicates:** ${duplicateGroups.map((rows) => `rows ${rows.join(" and ")}`).join("; ")}. Nothing was removed.
- **Condition not given:** row ${rowsText(missingCondition)}.
- **Spelling tidy-ups applied in separate \`cp_tidied_\` columns:** ${result.summary.tidiedCells} cells (for example \`apple\` to \`Apple\`). The original columns are unchanged.
`;

  const readme = `# Sample output

These files show what a finished job looks like. They were produced by \`npm run sample\` from the **synthetic** file
\`sample-data/messy-gadgets.csv\`. The products, prices, stock and warranty terms are invented and must not be used as real product facts.

| File | What it is |
| --- | --- |
| \`messy-gadgets/catalogpilot-catalogue.csv\` | The customer's original columns exactly as uploaded, followed by \`cp_\` columns (status, approved text, checks, tidied values). |
| \`messy-gadgets/catalogpilot-validation-report.csv\` | A row-by-row list of what was found, most important first. |
| \`messy-gadgets/delivery-note.txt\` | The message that goes to the customer with the two files. The store name and feedback link are examples. |
| \`BEFORE_AFTER.md\` | A readable before-and-after of the product names and what needed a decision. |

Open the CSV files in Excel, Numbers or Google Sheets. They are saved so the naira sign displays correctly.
`;

  return [
    { path: "sample-output/README.md", content: readme },
    { path: "sample-output/BEFORE_AFTER.md", content: beforeAfter },
    { path: "sample-output/messy-gadgets/catalogpilot-catalogue.csv", content: result.catalogueCsv },
    { path: "sample-output/messy-gadgets/catalogpilot-validation-report.csv", content: result.reportCsv },
    { path: "sample-output/messy-gadgets/delivery-note.txt", content: result.deliveryNote + "\n" },
  ];
}

if (require.main === module) {
  const root = join(__dirname, "../../..");
  for (const file of generateSample()) {
    const target = join(root, file.path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, file.content, "utf8");
    console.log(`wrote ${file.path}`);
  }
}
