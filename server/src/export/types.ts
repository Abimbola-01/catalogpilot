// Types shared with the client via type-only imports. Keep this file free of runtime code.
import type { GeneratedContent } from "../content/types";

export type ReviewStatus = "approved" | "rejected" | "pending";

export interface ExportReview {
  /** Spreadsheet-style row number: the header is row 1. */
  row: number;
  status: ReviewStatus;
  /** Who wrote the draft, for example "Template draft (no AI)". Only used for approved rows. */
  writtenBy?: string;
  /** The exact text the person approved. Required when status is "approved". */
  content?: GeneratedContent;
}

export interface ExportRequest {
  csv: string;
  /** One entry per column: a CatalogPilot field id, or null/"" for an ignored column. */
  mapping: (string | null)[];
  tidy: { spaces: string[]; spelling: string[] };
  reviews: ExportReview[];
  /** Optional wording for the delivery note. Used only to build the note; never stored. */
  note?: { customerName?: string; senderName?: string; packageName?: string; feedbackLink?: string };
}

export interface ExportSummary {
  totalRows: number;
  exportedRows: number;
  /** Rows left out because their cells may be shifted. They are listed in the report. */
  excludedRows: number;
  /** Exported rows with no product name. They are exported without content. */
  blockedRows: number;
  approved: number;
  rejected: number;
  pending: number;
  /** Exported rows that have no draft at all. */
  noDraft: number;
  approvedWithWarnings: number;
  /** Groups of rows that might be the same product (see the report). */
  duplicateGroups: number;
  /** Exported products whose price is blank. */
  missingPrices: number;
  tidiedCells: number;
  reportErrors: number;
  reportWarnings: number;
  reportNotes: number;
}

export interface ExportResponse {
  summary: ExportSummary;
  /** UTF-8 text starting with a byte-order mark so Excel shows symbols such as the naira sign correctly. */
  catalogueCsv: string;
  reportCsv: string;
  catalogueFileName: string;
  reportFileName: string;
  /** A ready-to-send message for the customer, built only from the numbers in the summary. */
  deliveryNote: string;
}
