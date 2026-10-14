import Papa from "papaparse";
import { CSV_LIMITS } from "./limits";
import type { CsvIssue, CsvPreviewResponse, CsvPreviewRow } from "./types";

export type CsvLimitCode = "empty_file" | "no_data_rows" | "too_many_rows" | "too_many_columns";

/** Thrown when a file is unusable or exceeds a hard limit. */
export class CsvLimitError extends Error {
  constructor(
    public readonly code: CsvLimitCode,
    message: string,
    public readonly limit?: number,
  ) {
    super(message);
    this.name = "CsvLimitError";
  }
}

/** The whole parsed file: every data row, with spreadsheet-style row numbers. */
export interface ParsedCsv {
  delimiter: string;
  headers: string[];
  rows: CsvPreviewRow[];
  issues: CsvIssue[];
  totalIssueCount: number;
}

/**
 * Parses CSV text and runs structural checks.
 * Never modifies cell values: what comes back is what was in the file.
 */
export function parseCsvDocument(rawText: string): ParsedCsv {
  const text = rawText.charCodeAt(0) === 0xfeff ? rawText.slice(1) : rawText; // strip UTF-8 BOM
  if (text.trim() === "") {
    throw new CsvLimitError("empty_file", "The file is empty.");
  }

  // Trailing line breaks are never data. Papa Parse's delimiter guess is unreliable with them on small files.
  const parsed = Papa.parse<string[]>(text.replace(/[\r\n]+$/, ""), {
    header: false,
    skipEmptyLines: false, // we skip blank rows ourselves so row numbers match a spreadsheet
    delimitersToGuess: [",", ";", "\t", "|"],
  });

  // Keep original row numbers (header = row 1), drop rows that are entirely blank.
  const records = parsed.data
    .map((cells, index) => ({ cells, rowNumber: index + 1 }))
    .filter((record) => record.cells.some((cell) => cell.trim() !== ""));

  if (records.length === 0) {
    throw new CsvLimitError("empty_file", "The file is empty.");
  }

  const [headerRecord, ...dataRecords] = records;
  const headers = headerRecord.cells;

  if (dataRecords.length === 0) {
    throw new CsvLimitError("no_data_rows", "The file has a header row but no product rows.");
  }
  if (dataRecords.length > CSV_LIMITS.maxRows) {
    throw new CsvLimitError(
      "too_many_rows",
      `The file has ${dataRecords.length} product rows. The limit is ${CSV_LIMITS.maxRows}.`,
      CSV_LIMITS.maxRows,
    );
  }
  if (headers.length > CSV_LIMITS.maxColumns) {
    throw new CsvLimitError(
      "too_many_columns",
      `The file has ${headers.length} columns. The limit is ${CSV_LIMITS.maxColumns}.`,
      CSV_LIMITS.maxColumns,
    );
  }

  const issues: CsvIssue[] = [];
  let totalIssueCount = 0;
  const addIssue = (issue: CsvIssue) => {
    totalIssueCount += 1;
    if (issues.length < CSV_LIMITS.maxIssuesReturned) issues.push(issue);
  };

  if (text.includes("\uFFFD")) {
    addIssue({
      code: "encoding_warning",
      message:
        "Some characters could not be read (shown as \uFFFD). Re-save the file as 'CSV UTF-8' so symbols like \u20A6 and accents are kept.",
    });
  }

  headers.forEach((header, index) => {
    if (header.trim() === "") {
      addIssue({
        code: "empty_header",
        message: `Column ${index + 1} has no header name.`,
        row: headerRecord.rowNumber,
        column: index + 1,
      });
    }
  });

  const firstSeen = new Map<string, number>();
  headers.forEach((header, index) => {
    const key = header.trim().toLowerCase();
    if (key === "") return;
    const first = firstSeen.get(key);
    if (first === undefined) {
      firstSeen.set(key, index);
    } else {
      addIssue({
        code: "duplicate_header",
        message: `Column ${index + 1} ("${header.trim()}") repeats the header of column ${first + 1}.`,
        row: headerRecord.rowNumber,
        column: index + 1,
      });
    }
  });

  for (const record of dataRecords) {
    if (record.cells.length !== headers.length) {
      addIssue({
        code: "inconsistent_row_length",
        message: `Row ${record.rowNumber} has ${record.cells.length} values but the header has ${headers.length} columns.`,
        row: record.rowNumber,
      });
    }
  }

  for (const error of parsed.errors) {
    if (error.code === "UndetectableDelimiter") continue; // normal for single-column files
    addIssue({
      code: "parse_error",
      message: error.message,
      row: error.row !== undefined ? error.row + 1 : undefined,
    });
  }

  return {
    delimiter: parsed.meta.delimiter,
    headers,
    rows: dataRecords,
    issues,
    totalIssueCount,
  };
}

/** The first rows plus counts and structural issues, for the upload preview. */
export function parseCsvPreview(rawText: string): CsvPreviewResponse {
  const doc = parseCsvDocument(rawText);
  return {
    delimiter: doc.delimiter,
    headers: doc.headers,
    rowCount: doc.rows.length,
    columnCount: doc.headers.length,
    previewRows: doc.rows.slice(0, CSV_LIMITS.previewRows),
    issues: doc.issues,
    totalIssueCount: doc.totalIssueCount,
  };
}
