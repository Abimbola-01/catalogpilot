import type { ContentKind, FactKey, ProductFacts } from "@catalogpilot/shared";
import type { Mapping } from "../csv/mapping";
import type { Row } from "../csv/parse";
import { isMissing } from "../quality/analyse";
import { tidy } from "../quality/text";

/** SKU, URL and unmapped columns are never sent. */
const ALWAYS: FactKey[] = ["name", "brand", "model", "category", "description", "storage", "condition", "warranty", "availability"];
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const PHONE = /(\+?234[\s-]?|\b0)[789][01]\d([\s-]?\d){7}\b/g;

/** What would be sent for one product. Price goes only when a sales caption is wanted. */
export function productFacts(row: Row, mapping: Mapping, kinds: ContentKind[]) {
  const keys: FactKey[] = kinds.some((k) => k === "whatsapp" || k === "social") ? [...ALWAYS, "price", "currency"] : ALWAYS;
  const facts: ProductFacts = {};
  let redacted = false;
  for (const key of keys) {
    const column = mapping[key];
    if (column === undefined) continue;
    const raw = row.cells[column] ?? "";
    if (isMissing(key, raw)) continue;
    const value = tidy(raw, key === "description");
    const safe = value.replace(EMAIL, "").replace(PHONE, "").trim();
    if (safe !== value) redacted = true;
    if (safe) facts[key] = safe.slice(0, key === "description" ? 2000 : 300);
  }
  return { facts, redacted };
}
