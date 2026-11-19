import type { ParsedCsv } from "../csv/parseCsv";
import { extractFacts } from "../content/facts";
import { checkContent } from "../content/safeguards";
import type { GeneratedContent } from "../content/types";
import { findDuplicateCandidates } from "../duplicates/duplicates";
import type { FieldId } from "../mapping/types";
import { reviewCatalogue } from "../review/review";
import { computeTidyEdits, TIDY_FIELDS } from "../tidy/tidy";
import { validateCatalogue } from "../validation/validate";
import { neutralizeFormula, toCsvText } from "./csvText";
import { buildDeliveryNote, type NoteOptions } from "./deliveryNote";
import type { ExportReview, ExportResponse, ExportSummary } from "./types";

export class ExportInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExportInputError";
  }
}

type Severity = "error" | "warning" | "info";
interface ReportLine {
  severity: Severity;
  area: string;
  row: number | null;
  column: string;
  problem: string;
  value: string;
}

const SEVERITY_ORDER: Record<Severity, number> = { error: 0, warning: 1, info: 2 };
const AREA_ORDER = ["Structure", "Required data", "Price", "SKU", "Possible duplicate", "Missing information", "Spelling", "Condition wording", "Extra spaces", "Content", "Tidy-up applied", "Excel safety"];
const TIDIED_NAMES: Partial<Record<FieldId, string>> = { productName: "product_name", brand: "brand", category: "category", storage: "storage", description: "description" };
const REQUIRED_CONTENT: (keyof GeneratedContent)[] = ["title", "description", "seoTitle", "metaDescription"];
const shorten = (value: string) => (value.length > 200 ? `${value.slice(0, 200)}…` : value);

/** Picks a column name that does not clash with any column already in the file. */
function uniqueName(wanted: string, taken: Set<string>): string {
  let name = wanted;
  let n = 2;
  while (taken.has(name.toLowerCase())) name = `${wanted}_${n++}`;
  taken.add(name.toLowerCase());
  return name;
}

/**
 * Builds the catalogue file and the validation report.
 * - The seller's original columns are exported exactly as they were.
 * - Everything CatalogPilot adds goes in separate "cp_" columns.
 * - Generated text is only included for products a person approved, and it is re-checked here against the file's own data.
 * - Rows whose cells may be shifted are left out (and listed in the report) because their cells cannot be placed safely.
 */
export function buildExport(
  doc: ParsedCsv,
  mapping: (FieldId | null)[],
  input: { tidy: { spaces: string[]; spelling: string[] }; reviews: ExportReview[]; note?: NoteOptions },
): ExportResponse & { summary: ExportSummary } {
  const column = (field: FieldId) => mapping.indexOf(field);
  const headerOf = (field: FieldId) => (column(field) === -1 ? "" : doc.headers[column(field)]);
  const aligned = doc.rows.filter((row) => row.cells.length === doc.headers.length);
  const nameColumn = column("productName");

  // ---- Check what the person decided ----
  const eligibleRows = new Set(aligned.filter((row) => row.cells[nameColumn].trim() !== "").map((row) => row.rowNumber));
  const reviewByRow = new Map<number, ExportReview>();
  for (const review of input.reviews) {
    if (!eligibleRows.has(review.row)) throw new ExportInputError(`Row ${review.row} is not a product row that can have content in this file.`);
    if (review.status === "approved") {
      const content = review.content;
      if (!content || REQUIRED_CONTENT.some((field) => content[field].trim() === "")) {
        throw new ExportInputError(`The approved text for row ${review.row} is incomplete, so it cannot be exported.`);
      }
    }
    reviewByRow.set(review.row, review);
  }

  const validation = validateCatalogue(doc, mapping, { maxIssues: Number.POSITIVE_INFINITY });
  const blocked = new Set(validation.issues.filter((issue) => issue.code === "name_missing").map((issue) => issue.row));
  const edits = computeTidyEdits(doc, mapping, input.tidy);
  const editedValue = new Map(edits.map((edit) => [`${edit.row}|${edit.fieldId}`, edit.after]));

  // ---- Columns ----
  const taken = new Set(doc.headers.map((header) => header.toLowerCase()));
  const approvedReviews = [...reviewByRow.values()].filter((review) => review.status === "approved");
  const hasCaption = approvedReviews.some((review) => (review.content?.whatsappCaption ?? "").trim() !== "");
  const names = {
    status: uniqueName("cp_status", taken),
    title: uniqueName("cp_title", taken),
    description: uniqueName("cp_description", taken),
    seoTitle: uniqueName("cp_seo_title", taken),
    meta: uniqueName("cp_meta_description", taken),
    caption: hasCaption ? uniqueName("cp_whatsapp_caption", taken) : null,
    writtenBy: uniqueName("cp_written_by", taken),
    checks: uniqueName("cp_checks", taken),
  };
  const tidiedFields = TIDY_FIELDS.filter((field) => edits.some((edit) => edit.fieldId === field));
  const tidiedNames = tidiedFields.map((field) => ({ field, name: uniqueName(`cp_tidied_${TIDIED_NAMES[field]}`, taken) }));

  const newHeaders = [names.status, names.title, names.description, names.seoTitle, names.meta, ...(names.caption ? [names.caption] : []), names.writtenBy, names.checks, ...tidiedNames.map((t) => t.name)];

  // ---- Rows ----
  const counts = { approved: 0, rejected: 0, pending: 0, noDraft: 0, blocked: 0, approvedWithWarnings: 0 };
  const lines: ReportLine[] = [];
  const catalogueRows: string[][] = [];

  for (const { rowNumber, cells } of aligned) {
    const review = reviewByRow.get(rowNumber);
    let status: string;
    let title = "", description = "", seoTitle = "", meta = "", caption = "", writtenBy = "", checks = "";

    if (blocked.has(rowNumber)) {
      status = "blocked";
      counts.blocked += 1;
    } else if (!review) {
      status = "no_draft";
      counts.noDraft += 1;
    } else if (review.status === "approved") {
      status = "approved";
      counts.approved += 1;
      const content = review.content!;
      ({ title, description, seoTitle, metaDescription: meta, whatsappCaption: caption } = content);
      writtenBy = review.writtenBy ?? "";
      const flags = checkContent(extractFacts(cells, mapping), content);
      checks = flags.length === 0 ? "OK" : flags.map((flag) => `${flag.field}: ${flag.message}`).join(" | ");
      if (flags.length > 0) {
        counts.approvedWithWarnings += 1;
        for (const flag of flags) {
          lines.push({ severity: "warning", area: "Content", row: rowNumber, column: names.title, problem: `Approved with a warning (${flag.field}): ${flag.message}`, value: flag.text });
        }
      }
    } else if (review.status === "rejected") {
      status = "rejected";
      counts.rejected += 1;
      lines.push({ severity: "info", area: "Content", row: rowNumber, column: names.title, problem: "Draft was rejected, so no generated text is exported for this product.", value: "" });
    } else {
      status = "needs_review";
      counts.pending += 1;
      lines.push({ severity: "info", area: "Content", row: rowNumber, column: names.title, problem: "Draft was written but not approved yet, so no generated text is exported for this product.", value: "" });
    }
    if (status === "no_draft" && input.reviews.length > 0) {
      lines.push({ severity: "info", area: "Content", row: rowNumber, column: names.title, problem: "No content was written for this product.", value: "" });
    }

    const generated = [status, title, description, seoTitle, meta, ...(names.caption ? [caption] : []), writtenBy, checks].map(neutralizeFormula);
    const tidied = tidiedNames.map(({ field }) => neutralizeFormula(editedValue.get(`${rowNumber}|${field}`) ?? cells[column(field)]));
    catalogueRows.push([...cells, ...generated, ...tidied]);
  }
  if (input.reviews.length === 0 && eligibleRows.size > 0) {
    lines.push({ severity: "info", area: "Content", row: null, column: "", problem: "No product content was written or approved, so none is exported.", value: "" });
  }

  // ---- Report: checks ----
  const areaFor = (code: string) => (code === "row_misaligned" ? "Structure" : code === "name_missing" ? "Required data" : code === "sku_duplicate" ? "SKU" : "Price");
  for (const issue of validation.issues) {
    lines.push({
      severity: issue.severity,
      area: areaFor(issue.code),
      row: issue.row,
      column: issue.header ?? "",
      problem: issue.code === "row_misaligned" ? `${issue.message} This row is NOT in the exported catalogue.` : issue.message,
      value: issue.value ?? "",
    });
  }
  for (const issue of doc.issues) {
    if (issue.code === "inconsistent_row_length") continue; // already reported as a misaligned row above
    lines.push({ severity: "warning", area: "Structure", row: issue.row ?? null, column: issue.column ? (doc.headers[issue.column - 1] ?? "") : "", problem: issue.message, value: "" });
  }

  const review = reviewCatalogue(doc, mapping, { maxRowsListed: Number.POSITIVE_INFINITY, maxVariantRows: Number.POSITIVE_INFINITY });
  for (const finding of review.missing) {
    for (const row of finding.rows) {
      lines.push({ severity: finding.severity, area: "Missing information", row, column: headerOf(finding.fieldId), problem: `${finding.label} is blank.`, value: "" });
    }
  }
  for (const group of review.spellingGroups) {
    const [mostUsed, ...others] = group.variants;
    for (const variant of others) {
      for (const row of variant.rows) {
        lines.push({ severity: "warning", area: "Spelling", row, column: headerOf(group.fieldId), problem: `Written differently from the most used spelling "${mostUsed.value}" (${mostUsed.count} times). Not changed unless you chose the tidy-up.`, value: variant.value });
      }
    }
  }
  for (const item of review.unrecognisedConditions) {
    for (const row of item.rows) {
      lines.push({ severity: "info", area: "Condition wording", row, column: headerOf("condition"), problem: "Condition wording is not one CatalogPilot recognises. It may be fine; please check it.", value: item.value });
    }
  }
  for (const finding of review.whitespace) {
    for (const row of finding.rows) {
      lines.push({ severity: "info", area: "Extra spaces", row, column: headerOf(finding.fieldId), problem: "Has spaces at the start or end, or repeated spaces.", value: "" });
    }
  }

  const duplicates = findDuplicateCandidates(doc, mapping, { maxGroups: Number.POSITIVE_INFINITY, maxRowsPerGroup: Number.POSITIVE_INFINITY });
  for (const group of duplicates.groups) {
    const rows = group.rows.map((row) => row.rowNumber);
    for (const row of group.rows) {
      const others = rows.filter((other) => other !== row.rowNumber).join(", ");
      const notes = group.notes.length > 0 ? ` ${group.notes.join(". ")}.` : "";
      lines.push({
        severity: group.confidence === "possible" ? "info" : "warning",
        area: "Possible duplicate",
        row: row.rowNumber,
        column: headerOf("productName"),
        problem: `Possible duplicate of row${rows.length > 2 ? "s" : ""} ${others} (${group.reasons.join(", ")}).${notes}`,
        value: row.values.productName ?? "",
      });
    }
  }

  for (const edit of edits) {
    lines.push({ severity: "info", area: "Tidy-up applied", row: edit.row, column: edit.header, problem: `You chose this tidy-up. The new value is in the "${tidiedNames.find((t) => t.field === edit.fieldId)?.name}" column; your original column is unchanged.`, value: `${shorten(edit.before)} -> ${shorten(edit.after)}` });
  }

  for (const { rowNumber, cells } of aligned) {
    cells.forEach((cell, index) => {
      if (/^[=+\-@\t\r]/.test(cell) && !/^-?\d+(\.\d+)?$/.test(cell)) {
        lines.push({ severity: "warning", area: "Excel safety", row: rowNumber, column: doc.headers[index], problem: `Starts with "${cell[0] === "\t" ? "a tab" : cell[0]}", so Excel or Google Sheets may treat it as a formula when the file is opened. It is exported exactly as you wrote it.`, value: shorten(cell) });
      }
    });
  }

  lines.sort(
    (a, b) =>
      SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
      AREA_ORDER.indexOf(a.area) - AREA_ORDER.indexOf(b.area) ||
      (a.row ?? 0) - (b.row ?? 0),
  );

  const catalogueCsv = toCsvText([...doc.headers, ...newHeaders], catalogueRows);
  const reportCsv = toCsvText(
    ["Severity", "Area", "Row", "Column", "Problem", "Value in your file"],
    lines.map((line) => [line.severity, line.area, line.row === null ? "" : String(line.row), line.column, line.problem, line.value].map(neutralizeFormula)),
  );

  const summary: ExportSummary = {
    totalRows: doc.rows.length,
    exportedRows: aligned.length,
    excludedRows: doc.rows.length - aligned.length,
    blockedRows: counts.blocked,
    approved: counts.approved,
    rejected: counts.rejected,
    pending: counts.pending,
    noDraft: counts.noDraft,
    approvedWithWarnings: counts.approvedWithWarnings,
    duplicateGroups: duplicates.groups.length,
    missingPrices: validation.byCode.find((entry) => entry.code === "price_missing")?.count ?? 0,
    tidiedCells: edits.length,
    reportErrors: lines.filter((line) => line.severity === "error").length,
    reportWarnings: lines.filter((line) => line.severity === "warning").length,
    reportNotes: lines.filter((line) => line.severity === "info").length,
  };

  const catalogueFileName = "catalogpilot-catalogue.csv";
  const reportFileName = "catalogpilot-validation-report.csv";
  const deliveryNote = buildDeliveryNote(summary, { catalogue: catalogueFileName, report: reportFileName }, input.note);
  return { summary, catalogueCsv, reportCsv, catalogueFileName, reportFileName, deliveryNote };
}
