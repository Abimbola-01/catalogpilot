// Types shared with the client via type-only imports. Keep this file free of runtime code.
import type { FieldId } from "../mapping/types";

/** exact = same title; likely = same SKU or very similar title; possible = similar title, check the details. */
export type DuplicateConfidence = "exact" | "likely" | "possible";

export interface DuplicateRow {
  /** Spreadsheet-style row number: the header is row 1. */
  rowNumber: number;
  /** Original cell text for the mapped fields worth comparing (shortened if very long). */
  values: Partial<Record<FieldId, string>>;
}

export interface DuplicateGroup {
  confidence: DuplicateConfidence;
  reasons: string[];
  /** Differences worth a look, for example different prices or conditions. */
  notes: string[];
  /** The first few rows of the group; totalRows is the full size. */
  rows: DuplicateRow[];
  totalRows: number;
}

export interface DuplicateReportResponse {
  rowsChecked: number;
  /** Rows left out because their cells may be shifted, or because they have no product name. */
  rowsSkipped: number;
  groupCount: number;
  rowsInGroups: number;
  /** The first groups, strongest first; groupCount always counts everything. */
  groups: DuplicateGroup[];
  /** True when the file was too large to compare every possible pair, so some candidates may be missing. */
  incomplete: boolean;
  /** Mapped fields used to rule out different products (storage, model, brand) or to add notes. */
  comparedFields: FieldId[];
}
