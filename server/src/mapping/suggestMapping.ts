import { FIELD_ORDER, FIELD_RULES } from "./fields";
import type { ColumnSuggestion, FieldId } from "./types";

/** Lowercases, drops bracketed text such as "(NGN)", and removes everything except letters and digits. */
export function normalizeHeader(header: string): string {
  return header
    .replace(/\([^)]*\)/g, " ")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

interface Candidate {
  columnIndex: number;
  fieldId: FieldId;
  /** 100 for an exact match; otherwise the length of the longest partial term found (more specific wins). */
  score: number;
}

/**
 * Suggests which CatalogPilot field each CSV column holds. Deterministic and conservative:
 * a column with no confident match is left unmapped for the person to decide.
 * Each field is suggested for at most one column, and each column gets at most one field.
 */
export function suggestMapping(headers: string[]): ColumnSuggestion[] {
  const candidates: Candidate[] = [];

  headers.forEach((header, columnIndex) => {
    const normalized = normalizeHeader(header);
    if (normalized === "") return;

    for (const fieldId of FIELD_ORDER) {
      const rule = FIELD_RULES[fieldId];
      if (rule.blocked.some((term) => normalized.includes(term))) continue;

      if (rule.exact.includes(normalized)) {
        candidates.push({ columnIndex, fieldId, score: 100 });
        continue;
      }
      const matched = rule.partial.filter((term) => normalized.includes(term));
      if (matched.length > 0) {
        candidates.push({ columnIndex, fieldId, score: Math.max(...matched.map((term) => term.length)) });
      }
    }
  });

  candidates.sort(
    (a, b) =>
      b.score - a.score ||
      a.columnIndex - b.columnIndex ||
      FIELD_ORDER.indexOf(a.fieldId) - FIELD_ORDER.indexOf(b.fieldId),
  );

  const usedColumns = new Set<number>();
  const usedFields = new Set<FieldId>();
  const assigned = new Map<number, Candidate>();
  for (const candidate of candidates) {
    if (usedColumns.has(candidate.columnIndex) || usedFields.has(candidate.fieldId)) continue;
    usedColumns.add(candidate.columnIndex);
    usedFields.add(candidate.fieldId);
    assigned.set(candidate.columnIndex, candidate);
  }

  return headers.map((header, columnIndex) => {
    const match = assigned.get(columnIndex);
    return {
      columnIndex,
      header,
      fieldId: match ? match.fieldId : null,
      confidence: match ? (match.score === 100 ? "high" : "medium") : "none",
    };
  });
}
