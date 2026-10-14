// Types shared with the client via type-only imports. Keep this file free of runtime code and imports.

export type CsvIssueCode =
  | "empty_header"
  | "duplicate_header"
  | "inconsistent_row_length"
  | "parse_error"
  | "encoding_warning";

export interface CsvIssue {
  code: CsvIssueCode;
  message: string;
  /** Spreadsheet-style row number: the header is row 1. */
  row?: number;
  /** 1-based column number. */
  column?: number;
}

export interface CsvPreviewRow {
  /** Spreadsheet-style row number: the header is row 1. */
  rowNumber: number;
  /** Original cell text, exactly as it appeared in the file. */
  cells: string[];
}

export interface CsvPreviewResponse {
  delimiter: string;
  headers: string[];
  rowCount: number;
  columnCount: number;
  previewRows: CsvPreviewRow[];
  issues: CsvIssue[];
  /** Total issues found; may be larger than issues.length because the list is capped. */
  totalIssueCount: number;
}

export interface ApiError {
  error: string;
  message?: string;
  limit?: number;
}
