import type { ParsedCsv } from "../csv/parseCsv";
import { FIELD_RULES } from "../mapping/fields";
import type { FieldId } from "../mapping/types";
import { clean, variantKey } from "../text/normalize";
import type {
  TidyChange,
  TidyKind,
  TidyPreviewResponse,
  TidySpacesSuggestion,
  TidySpellingSuggestion,
  TidySuggestResponse,
} from "./types";

/**
 * Only these fields can ever be tidied. Prices, model numbers, SKUs, condition, warranty and stock are
 * deliberately absent: a changed value there would change a product fact.
 */
export const TIDY_FIELDS: FieldId[] = ["productName", "brand", "category", "storage", "description"];
/** Fields where making a person's own spellings match each other is offered. */
export const TIDY_SPELLING_FIELDS: FieldId[] = ["brand", "category", "storage"];

const MAX_EXAMPLES = 3;
const MAX_CHANGES_RETURNED = 200;
const MAX_VALUE_LENGTH = 120;

const shorten = (value: string) => (value.length > MAX_VALUE_LENGTH ? `${value.slice(0, MAX_VALUE_LENGTH)}…` : value);

export class TidyChoiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TidyChoiceError";
  }
}

/** Removes leading, trailing and repeated spaces. Descriptions keep their line breaks. */
export function tidySpaces(fieldId: FieldId, value: string): string {
  if (value.trim() === "") return value;
  if (fieldId === "description") {
    return value.replace(/[ \t\u00A0]+/g, " ").replace(/ *\n */g, "\n").trim();
  }
  return value.trim().replace(/\s+/g, " ");
}

interface SpellingGroup {
  id: string;
  fieldId: FieldId;
  key: string;
  target: string;
  variants: { value: string; count: number }[];
}

function buildPlan(doc: ParsedCsv, mapping: (FieldId | null)[]) {
  const column = (fieldId: FieldId) => mapping.indexOf(fieldId);
  const aligned = doc.rows.filter((row) => row.cells.length === doc.headers.length);

  const groups: SpellingGroup[] = [];
  for (const fieldId of TIDY_SPELLING_FIELDS) {
    const col = column(fieldId);
    if (col === -1) continue;
    const byKey = new Map<string, Map<string, number>>();
    for (const { cells } of aligned) {
      const value = clean(cells[col]);
      if (value === "") continue;
      const key = variantKey(fieldId, value);
      const variants = byKey.get(key) ?? new Map<string, number>();
      variants.set(value, (variants.get(value) ?? 0) + 1);
      byKey.set(key, variants);
    }
    let ordinal = 0;
    for (const [key, variants] of byKey) {
      if (variants.size < 2) continue;
      const sorted = [...variants.entries()]
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count); // stable: ties keep first-appearance order
      groups.push({ id: `${fieldId}.${ordinal++}`, fieldId, key, target: sorted[0].value, variants: sorted });
    }
  }
  return { column, aligned, groups };
}

/** What could be tidied. Reports only: nothing is changed and nothing is chosen for the person. */
export function suggestTidyUps(doc: ParsedCsv, mapping: (FieldId | null)[]): TidySuggestResponse {
  const { column, aligned, groups } = buildPlan(doc, mapping);

  const spaces: TidySpacesSuggestion[] = [];
  for (const fieldId of TIDY_FIELDS) {
    const col = column(fieldId);
    if (col === -1) continue;
    const suggestion: TidySpacesSuggestion = { fieldId, label: FIELD_RULES[fieldId].label, count: 0, examples: [] };
    for (const { rowNumber, cells } of aligned) {
      const raw = cells[col];
      const tidied = tidySpaces(fieldId, raw);
      if (tidied !== raw) {
        suggestion.count += 1;
        if (suggestion.examples.length < MAX_EXAMPLES) {
          suggestion.examples.push({ row: rowNumber, before: shorten(raw), after: shorten(tidied) });
        }
      }
    }
    if (suggestion.count > 0) spaces.push(suggestion);
  }

  const spelling: TidySpellingSuggestion[] = groups.map((group) => ({
    id: group.id,
    fieldId: group.fieldId,
    label: FIELD_RULES[group.fieldId].label,
    target: group.target,
    variants: group.variants,
    changeCount: group.variants.filter((variant) => variant.value !== group.target).reduce((sum, v) => sum + v.count, 0),
  }));

  return { rowsChecked: aligned.length, rowsSkipped: doc.rows.length - aligned.length, spaces, spelling };
}

export interface TidyEdit {
  row: number;
  fieldId: FieldId;
  /** 0-based column index in the file. */
  column: number;
  header: string;
  /** Full original and new text (never shortened). */
  before: string;
  after: string;
  kinds: TidyKind[];
}

/**
 * Works out every change the chosen tidy-ups would make, with full values. The file itself is never modified.
 * Used by the preview (which shortens and caps for display) and by the export (which needs the full text).
 */
export function computeTidyEdits(
  doc: ParsedCsv,
  mapping: (FieldId | null)[],
  choices: { spaces: string[]; spelling: string[] },
): TidyEdit[] {
  const { column, aligned, groups } = buildPlan(doc, mapping);

  for (const field of choices.spaces) {
    if (!(TIDY_FIELDS as string[]).includes(field)) throw new TidyChoiceError("That field cannot be tidied.");
  }
  const chosenGroups = new Map<string, SpellingGroup>();
  for (const id of choices.spelling) {
    const group = groups.find((candidate) => candidate.id === id);
    if (!group) throw new TidyChoiceError("That spelling fix does not exist for this file.");
    chosenGroups.set(`${group.fieldId}|${group.key}`, group);
  }
  const spaceFields = new Set(choices.spaces);

  const edits: TidyEdit[] = [];
  for (const { rowNumber, cells } of aligned) {
    for (const fieldId of TIDY_FIELDS) {
      const col = column(fieldId);
      if (col === -1) continue;
      const raw = cells[col];
      let value = raw;
      const kinds: TidyKind[] = [];

      if (spaceFields.has(fieldId)) {
        const tidied = tidySpaces(fieldId, raw);
        if (tidied !== raw) {
          value = tidied;
          kinds.push("spaces");
        }
      }
      const cleaned = clean(raw);
      const group = cleaned === "" ? undefined : chosenGroups.get(`${fieldId}|${variantKey(fieldId, cleaned)}`);
      if (group && cleaned !== group.target) {
        value = group.target;
        kinds.push("spelling");
      }

      if (value !== raw) edits.push({ row: rowNumber, fieldId, column: col, header: doc.headers[col], before: raw, after: value, kinds });
    }
  }
  return edits;
}

/** Shows exactly what the chosen tidy-ups would change, shortened and capped for display. */
export function previewTidyUps(
  doc: ParsedCsv,
  mapping: (FieldId | null)[],
  choices: { spaces: string[]; spelling: string[] },
): TidyPreviewResponse {
  const edits = computeTidyEdits(doc, mapping, choices);
  return {
    changedCells: edits.length,
    changedRows: new Set(edits.map((edit) => edit.row)).size,
    changes: edits.slice(0, MAX_CHANGES_RETURNED).map((edit) => ({
      row: edit.row,
      fieldId: edit.fieldId,
      header: edit.header,
      before: shorten(edit.before),
      after: shorten(edit.after),
      kinds: edit.kinds,
    })),
  };
}
