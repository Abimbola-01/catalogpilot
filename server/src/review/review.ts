import type { ParsedCsv } from "../csv/parseCsv";
import { FIELD_RULES } from "../mapping/fields";
import type { FieldId } from "../mapping/types";
import type {
  MissingFinding,
  ReviewReportResponse,
  ReviewSeverity,
  SpellingGroup,
  UnrecognisedValue,
  ValueSummary,
  WhitespaceFinding,
} from "./types";

const MAX_ROWS_LISTED = 20;
const MAX_VARIANT_ROWS = 5;
const MAX_SUMMARY_VALUES = 30;

/** Fields checked for blank cells. Brand, category and condition matter most for trust and search. */
const MISSING_CHECKS: { fieldId: FieldId; severity: ReviewSeverity }[] = [
  { fieldId: "brand", severity: "warning" },
  { fieldId: "category", severity: "warning" },
  { fieldId: "condition", severity: "warning" },
  { fieldId: "sku", severity: "info" },
  { fieldId: "model", severity: "info" },
  { fieldId: "storage", severity: "info" },
  { fieldId: "warranty", severity: "info" },
  { fieldId: "stock", severity: "info" },
  { fieldId: "description", severity: "info" },
];

const SPELLING_FIELDS: FieldId[] = ["brand", "category", "condition", "model", "storage", "warranty"];
const SUMMARY_FIELDS: FieldId[] = ["brand", "category", "condition", "storage", "warranty"];
const WHITESPACE_FIELDS: FieldId[] = [
  "productName",
  "sku",
  "brand",
  "model",
  "category",
  "storage",
  "condition",
  "warranty",
  "description",
];

/** Condition wordings we recognise (normalised). Anything else is shown for a person to check, not rejected. */
const KNOWN_CONDITIONS = new Set([
  "brandnew",
  "new",
  "ukused",
  "usused",
  "fairlyused",
  "used",
  "refurbished",
  "openbox",
  "tokunbo",
  "foreignused",
  "preowned",
  "secondhand",
]);

const label = (fieldId: FieldId) => FIELD_RULES[fieldId].label;

/** Extra spaces collapsed, for display and grouping only. The file itself is never changed. */
const clean = (raw: string) => raw.trim().replace(/\s+/g, " ");

/** Values that differ only by capitalisation (or, for storage/model, spaces) share a key. */
function variantKey(fieldId: FieldId, raw: string): string {
  const lower = clean(raw).toLowerCase();
  return fieldId === "storage" || fieldId === "model" ? lower.replace(/\s/g, "") : lower;
}

const addRow = (rows: number[], row: number, cap: number) => {
  if (rows.length < cap) rows.push(row);
};

/**
 * Quality review of the confirmed mapping. Flags only: nothing is changed, merged or corrected.
 * Rows whose length does not match the header are skipped because their cells may be shifted.
 */
export function reviewCatalogue(doc: ParsedCsv, mapping: (FieldId | null)[]): ReviewReportResponse {
  const columnOf = (fieldId: FieldId) => mapping.indexOf(fieldId);
  const aligned = doc.rows.filter((row) => row.cells.length === doc.headers.length);

  // Missing information
  const missing: MissingFinding[] = [];
  const notMapped: { fieldId: FieldId; label: string }[] = [];
  for (const { fieldId, severity } of MISSING_CHECKS) {
    const column = columnOf(fieldId);
    if (column === -1) {
      notMapped.push({ fieldId, label: label(fieldId) });
      continue;
    }
    const finding: MissingFinding = { fieldId, label: label(fieldId), severity, count: 0, rows: [] };
    for (const { rowNumber, cells } of aligned) {
      if (cells[column].trim() === "") {
        finding.count += 1;
        addRow(finding.rows, rowNumber, MAX_ROWS_LISTED);
      }
    }
    missing.push(finding);
  }

  // Spelling groups (same value, written differently)
  const spellingGroups: SpellingGroup[] = [];
  for (const fieldId of SPELLING_FIELDS) {
    const column = columnOf(fieldId);
    if (column === -1) continue;
    const byKey = new Map<string, Map<string, { count: number; rows: number[] }>>();
    for (const { rowNumber, cells } of aligned) {
      const value = clean(cells[column]);
      if (value === "") continue;
      const key = variantKey(fieldId, value);
      const variants = byKey.get(key) ?? new Map();
      const entry = variants.get(value) ?? { count: 0, rows: [] };
      entry.count += 1;
      addRow(entry.rows, rowNumber, MAX_VARIANT_ROWS);
      variants.set(value, entry);
      byKey.set(key, variants);
    }
    for (const variants of byKey.values()) {
      if (variants.size < 2) continue;
      spellingGroups.push({
        fieldId,
        label: label(fieldId),
        variants: [...variants.entries()]
          .map(([value, entry]) => ({ value, ...entry }))
          .sort((a, b) => b.count - a.count), // stable sort: ties keep first-appearance order
      });
    }
  }

  // Values in use, so a person can see wording differences that no rule could safely decide
  const valueSummaries: ValueSummary[] = [];
  for (const fieldId of SUMMARY_FIELDS) {
    const column = columnOf(fieldId);
    if (column === -1) continue;
    const counts = new Map<string, number>();
    for (const { cells } of aligned) {
      const value = clean(cells[column]);
      if (value !== "") counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    if (counts.size === 0) continue;
    valueSummaries.push({
      fieldId,
      label: label(fieldId),
      distinctCount: counts.size,
      values: [...counts.entries()]
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count) // stable: ties keep first-appearance order
        .slice(0, MAX_SUMMARY_VALUES),
    });
  }

  // Condition wording we do not recognise
  const unrecognisedConditions: UnrecognisedValue[] = [];
  const conditionColumn = columnOf("condition");
  if (conditionColumn !== -1) {
    const unknown = new Map<string, UnrecognisedValue>();
    for (const { rowNumber, cells } of aligned) {
      const value = clean(cells[conditionColumn]);
      if (value === "" || KNOWN_CONDITIONS.has(value.toLowerCase().replace(/[^a-z0-9]/g, ""))) continue;
      const entry = unknown.get(value) ?? { value, count: 0, rows: [] };
      entry.count += 1;
      addRow(entry.rows, rowNumber, MAX_VARIANT_ROWS);
      unknown.set(value, entry);
    }
    unrecognisedConditions.push(...[...unknown.values()].sort((a, b) => b.count - a.count));
  }

  // Leading, trailing or repeated spaces
  const whitespace: WhitespaceFinding[] = [];
  for (const fieldId of WHITESPACE_FIELDS) {
    const column = columnOf(fieldId);
    if (column === -1) continue;
    const finding: WhitespaceFinding = { fieldId, label: label(fieldId), count: 0, rows: [] };
    for (const { rowNumber, cells } of aligned) {
      const raw = cells[column];
      if (raw.trim() !== "" && (raw !== raw.trim() || /\s{2,}/.test(raw))) {
        finding.count += 1;
        addRow(finding.rows, rowNumber, MAX_ROWS_LISTED);
      }
    }
    if (finding.count > 0) whitespace.push(finding);
  }

  return {
    rowsChecked: aligned.length,
    rowsSkipped: doc.rows.length - aligned.length,
    missing,
    notMapped,
    spellingGroups,
    valueSummaries,
    unrecognisedConditions,
    whitespace,
  };
}
