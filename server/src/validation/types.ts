// Types shared with the client via type-only imports. Keep this file free of runtime code.
import type { FieldId } from "../mapping/types";

export type Severity = "error" | "warning";

export type ValidationCode = "row_misaligned" | "name_missing" | "price_missing" | "price_invalid" | "price_zero" | "sku_duplicate";

export interface ValidationIssue {
  /** Spreadsheet-style row number: the header is row 1. */
  row: number;
  fieldId: FieldId | null;
  /** 1-based column number and the header as written in the file. */
  column?: number;
  header?: string;
  severity: Severity;
  code: ValidationCode;
  message: string;
  /** The original cell text (shortened if very long). Never modified. */
  value?: string;
}

export interface ValidationCodeSummary {
  code: ValidationCode;
  label: string;
  severity: Severity;
  count: number;
}

export interface ValidationReportResponse {
  totalRows: number;
  /** Rows with at least one error. */
  rowsBlocked: number;
  /** Rows with warnings only. */
  rowsNeedReview: number;
  /** Rows where these checks found nothing. More checks are added in later phases. */
  rowsReady: number;
  totalIssueCount: number;
  byCode: ValidationCodeSummary[];
  /** The first issues, capped; totalIssueCount and byCode always count everything. */
  issues: ValidationIssue[];
  mappedFields: FieldId[];
}
