import type { FieldId } from "../mapping/types";

/** Extra spaces collapsed, for display and grouping only. The file itself is never changed. */
export const clean = (raw: string) => raw.trim().replace(/\s+/g, " ");

/** Values that differ only by capitalisation (or, for storage/model, spaces) share a key. */
export function variantKey(fieldId: FieldId, raw: string): string {
  const lower = clean(raw).toLowerCase();
  return fieldId === "storage" || fieldId === "model" ? lower.replace(/\s/g, "") : lower;
}
