// Types shared with the client via type-only imports. Keep this file free of runtime code.
import type { FieldId } from "../mapping/types";

export type ReviewSeverity = "warning" | "info";

export interface MissingFinding {
  fieldId: FieldId;
  label: string;
  severity: ReviewSeverity;
  /** Rows where the mapped cell is blank. */
  count: number;
  /** Spreadsheet-style row numbers (header = row 1); only the first few are listed. */
  rows: number[];
}

export interface SpellingVariant {
  /** The cell text as written (extra spaces collapsed for display only). */
  value: string;
  count: number;
  rows: number[];
}

/** The same value written in different ways, for example "Apple" and "apple". */
export interface SpellingGroup {
  fieldId: FieldId;
  label: string;
  variants: SpellingVariant[];
}

export interface ValueSummary {
  fieldId: FieldId;
  label: string;
  distinctCount: number;
  /** Most used first; capped. */
  values: { value: string; count: number }[];
}

export interface UnrecognisedValue {
  value: string;
  count: number;
  rows: number[];
}

export interface WhitespaceFinding {
  fieldId: FieldId;
  label: string;
  count: number;
  rows: number[];
}

export interface ReviewReportResponse {
  rowsChecked: number;
  /** Rows left out because their cells may be shifted (see the data check). */
  rowsSkipped: number;
  missing: MissingFinding[];
  /** Fields that have no column in the file, so nothing could be checked. */
  notMapped: { fieldId: FieldId; label: string }[];
  spellingGroups: SpellingGroup[];
  valueSummaries: ValueSummary[];
  unrecognisedConditions: UnrecognisedValue[];
  whitespace: WhitespaceFinding[];
}
