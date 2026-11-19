import { describe, expect, it } from "vitest";
import { buildDeliveryNote } from "./deliveryNote";
import type { ExportSummary } from "./types";

const files = { catalogue: "catalogpilot-catalogue.csv", report: "catalogpilot-validation-report.csv" };
const summary = (over: Partial<ExportSummary> = {}): ExportSummary => ({
  totalRows: 16, exportedRows: 14, excludedRows: 2, blockedRows: 0, approved: 11, rejected: 2, pending: 1, noDraft: 0,
  approvedWithWarnings: 0, duplicateGroups: 3, missingPrices: 2, tidiedCells: 4, reportErrors: 2, reportWarnings: 13, reportNotes: 22, ...over,
});

describe("buildDeliveryNote", () => {
  it("states the counts from the summary and what was left out", () => {
    const note = buildDeliveryNote(summary(), files, { customerName: "Ada Stores", senderName: "Abimbola", packageName: "Starter (up to 50 products)", feedbackLink: "https://example.com/f" });
    expect(note).toContain("Hello Ada Stores,");
    expect(note).toContain("Products checked: 16. In the catalogue file: 14. Left out: 2, because their cells looked shifted");
    expect(note).toContain("New text approved for 11 products. The other 3 have no new text in this file.");
    expect(note).toContain('Tidy-ups applied: 4 cells, in separate "cp_tidied_" columns. Your own columns were not changed.');
    expect(note).toContain("In the report: 2 errors, 13 warnings, 22 notes.");
    expect(note).toContain("Products with no price: 2.");
    expect(note).toContain("Groups of rows that might be the same product: 3. Please decide which to keep; I did not remove anything.");
    expect(note).toContain("Package: Starter (up to 50 products).");
    expect(note).toContain("I would value your feedback: https://example.com/f");
    expect(note.trimEnd().endsWith("Thank you,\nAbimbola")).toBe(true);
  });

  it("leaves out lines that do not apply instead of printing zeros", () => {
    const note = buildDeliveryNote(summary({ excludedRows: 0, exportedRows: 16, approved: 16, tidiedCells: 0, missingPrices: 0, duplicateGroups: 0, reportErrors: 0, reportWarnings: 0, reportNotes: 0 }), files);
    expect(note).not.toMatch(/Left out|Tidy-ups|no price|might be the same product|The other/);
    expect(note).toContain("New text approved for 16 products.");
    expect(note).toContain("In the report: 0 errors, 0 warnings, 0 notes.");
    expect(note).toContain("Hello there,");
    expect(note).toContain("[Your name]");
    expect(note).not.toContain("Package:");
    expect(note).toContain("If you have a minute, tell me what was useful and what was missing.");
  });

  it("uses singular wording for single items", () => {
    const note = buildDeliveryNote(summary({ totalRows: 2, exportedRows: 2, excludedRows: 0, approved: 1, tidiedCells: 1, reportErrors: 1, reportWarnings: 1, reportNotes: 1, approvedWithWarnings: 1 }), files);
    expect(note).toContain("New text approved for 1 product. The other 1 has no new text in this file.");
    expect(note).toContain("Tidy-ups applied: 1 cell,");
    expect(note).toContain("In the report: 1 error, 1 warning, 1 note.");
    expect(note).toContain('1 approved text still carries a warning in the "cp_checks" column. Please read it before using.');
  });

  it("keeps pasted names and links on one short line", () => {
    const note = buildDeliveryNote(summary(), files, { customerName: "  Ada\n\nStores  ", senderName: "A\tB", packageName: "x".repeat(300), feedbackLink: "https://x.test/a\nb" });
    expect(note).toContain("Hello Ada Stores,");
    expect(note).toContain("\nA B");
    expect(note).toContain(`Package: ${"x".repeat(100)}.`);
    expect(note).toContain("feedback: https://x.test/a b");
  });

  it("makes no promise about results and tells the customer that product facts are theirs to confirm", () => {
    const note = buildDeliveryNote(summary(), files);
    expect(note).not.toMatch(/guarantee|more sales|rank|boost|increase/i);
    expect(note).toContain("Prices, stock, warranty, condition and delivery details are yours. I do not change them");
  });
});
