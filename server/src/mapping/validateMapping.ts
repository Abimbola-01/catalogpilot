import { CSV_LIMITS } from "../csv/limits";
import { FIELD_ORDER, FIELD_RULES } from "./fields";
import type { FieldId } from "./types";

type Result<T> = { ok: true; value: T } | { ok: false; message: string };

/** Parses a mapping sent as "sku,productName,,brand" (an empty entry means "ignore this column"). */
export function parseMappingParam(raw: unknown): Result<(FieldId | null)[]> {
  if (typeof raw !== "string" || raw.length > 2000) {
    return { ok: false, message: "Send the column mapping as a comma-separated list in the 'mapping' parameter." };
  }
  const tokens = raw.split(",").map((token) => token.trim());
  if (tokens.length > CSV_LIMITS.maxColumns) {
    return { ok: false, message: `The mapping lists more than ${CSV_LIMITS.maxColumns} columns.` };
  }
  const value: (FieldId | null)[] = [];
  for (const token of tokens) {
    if (token === "") {
      value.push(null);
    } else if ((FIELD_ORDER as string[]).includes(token)) {
      value.push(token as FieldId);
    } else {
      return { ok: false, message: "The mapping contains a field name that CatalogPilot does not recognise." };
    }
  }
  return { ok: true, value };
}

/** Server-side rules for a mapping, checked again here even though the browser also checks them. */
export function validateMapping(mapping: (FieldId | null)[], columnCount: number): Result<null> {
  if (mapping.length !== columnCount) {
    return {
      ok: false,
      message: `The mapping covers ${mapping.length} columns but the file has ${columnCount}.`,
    };
  }
  const used = mapping.filter((field): field is FieldId => field !== null);
  if (new Set(used).size !== used.length) {
    return { ok: false, message: "A CatalogPilot field is assigned to more than one column." };
  }
  for (const id of FIELD_ORDER) {
    if (FIELD_RULES[id].required && !used.includes(id)) {
      return { ok: false, message: `${FIELD_RULES[id].label} must be mapped to a column.` };
    }
  }
  return { ok: true, value: null };
}
