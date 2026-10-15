// Types shared with the client via type-only imports. Keep this file free of runtime code.
import type { FieldId } from "../mapping/types";

export type TidyKind = "spaces" | "spelling";

export interface TidySpacesSuggestion {
  fieldId: FieldId;
  label: string;
  /** Cells with leading, trailing or repeated spaces. */
  count: number;
  examples: { row: number; before: string; after: string }[];
}

export interface TidySpellingSuggestion {
  /** Stable for the same file and mapping, for example "brand.0". Sent back to choose this fix. */
  id: string;
  fieldId: FieldId;
  label: string;
  /** The spelling already used most often in the file (first one seen if tied). */
  target: string;
  variants: { value: string; count: number }[];
  /** How many cells would change to match the target. */
  changeCount: number;
}

export interface TidySuggestResponse {
  rowsChecked: number;
  rowsSkipped: number;
  spaces: TidySpacesSuggestion[];
  spelling: TidySpellingSuggestion[];
}

export interface TidyChange {
  /** Spreadsheet-style row number: the header is row 1. */
  row: number;
  fieldId: FieldId;
  header: string;
  /** The original cell text. It is never overwritten in the file. */
  before: string;
  after: string;
  kinds: TidyKind[];
}

export interface TidyPreviewResponse {
  changedCells: number;
  changedRows: number;
  /** The first changes; changedCells always counts everything. */
  changes: TidyChange[];
}
