import type { ParsedCsv } from "../csv/parseCsv";
import type { FieldId } from "../mapping/types";
import { parsePrice } from "./parsePrice";
import type {
  Severity,
  ValidationCode,
  ValidationCodeSummary,
  ValidationIssue,
  ValidationReportResponse,
} from "./types";

export const MAX_ISSUES_RETURNED = 500;
const MAX_VALUE_LENGTH = 80;

const CODE_INFO: Record<ValidationCode, { label: string; severity: Severity }> = {
  row_misaligned: { label: "Rows with the wrong number of values", severity: "error" },
  name_missing: { label: "Missing product name", severity: "error" },
  price_missing: { label: "Missing price", severity: "warning" },
  price_invalid: { label: "Price is not a clear amount", severity: "warning" },
  price_zero: { label: "Price is zero", severity: "warning" },
  sku_duplicate: { label: "Repeated SKU", severity: "warning" },
};

function shorten(value: string): string {
  return value.length > MAX_VALUE_LENGTH ? `${value.slice(0, MAX_VALUE_LENGTH)}…` : value;
}

/**
 * Checks each row against the confirmed column mapping. Reports problems only: it never changes,
 * repairs or guesses any value. Rows whose length does not match the header are flagged and their
 * content is not checked, because their cells may be shifted.
 */
export function validateCatalogue(
  doc: ParsedCsv,
  mapping: (FieldId | null)[],
  options: { maxIssues?: number } = {},
): ValidationReportResponse {
  const maxIssues = options.maxIssues ?? MAX_ISSUES_RETURNED;
  const columnOf = (field: FieldId) => mapping.indexOf(field);
  const nameCol = columnOf("productName");
  const priceCol = columnOf("price");
  const skuCol = columnOf("sku");

  const issues: ValidationIssue[] = [];
  let totalIssueCount = 0;
  const counts = new Map<ValidationCode, number>();
  const rowSeverity = new Map<number, Severity>();
  const firstRowForSku = new Map<string, number>();

  const add = (
    row: number,
    code: ValidationCode,
    message: string,
    fieldId: FieldId | null = null,
    column?: number,
    value?: string,
  ) => {
    const severity = CODE_INFO[code].severity;
    totalIssueCount += 1;
    counts.set(code, (counts.get(code) ?? 0) + 1);
    if (severity === "error" || !rowSeverity.has(row)) rowSeverity.set(row, severity);
    if (issues.length < maxIssues) {
      issues.push({
        row,
        fieldId,
        column: column === undefined ? undefined : column + 1,
        header: column === undefined ? undefined : doc.headers[column],
        severity,
        code,
        message,
        value: value === undefined ? undefined : shorten(value),
      });
    }
  };

  for (const { rowNumber, cells } of doc.rows) {
    if (cells.length !== doc.headers.length) {
      add(
        rowNumber,
        "row_misaligned",
        `Row ${rowNumber} has ${cells.length} values but the header has ${doc.headers.length} columns, so its cells may be shifted. Its contents were not checked.`,
      );
      continue;
    }

    if (cells[nameCol].trim() === "") {
      add(rowNumber, "name_missing", "Product name is empty.", "productName", nameCol);
    }

    if (priceCol !== -1) {
      const raw = cells[priceCol];
      if (raw.trim() === "") {
        add(rowNumber, "price_missing", "Price is missing.", "price", priceCol);
      } else {
        const amount = parsePrice(raw);
        if (amount === null) {
          add(rowNumber, "price_invalid", "Price is not a clear amount. Check it by hand.", "price", priceCol, raw);
        } else if (amount === 0) {
          add(rowNumber, "price_zero", "Price is 0.", "price", priceCol, raw);
        }
      }
    }

    if (skuCol !== -1) {
      const raw = cells[skuCol];
      const key = raw.trim().toLowerCase();
      if (key !== "") {
        const first = firstRowForSku.get(key);
        if (first === undefined) {
          firstRowForSku.set(key, rowNumber);
        } else {
          add(rowNumber, "sku_duplicate", `This SKU was already used on row ${first}.`, "sku", skuCol, raw);
        }
      }
    }
  }

  const byCode: ValidationCodeSummary[] = [...counts.entries()]
    .map(([code, count]) => ({ code, count, label: CODE_INFO[code].label, severity: CODE_INFO[code].severity }))
    .sort((a, b) => (a.severity === b.severity ? b.count - a.count : a.severity === "error" ? -1 : 1));

  const severities = [...rowSeverity.values()];
  const rowsBlocked = severities.filter((s) => s === "error").length;
  const rowsNeedReview = severities.filter((s) => s === "warning").length;

  return {
    totalRows: doc.rows.length,
    rowsBlocked,
    rowsNeedReview,
    rowsReady: doc.rows.length - rowsBlocked - rowsNeedReview,
    totalIssueCount,
    byCode,
    issues,
    mappedFields: mapping.filter((field): field is FieldId => field !== null),
  };
}
