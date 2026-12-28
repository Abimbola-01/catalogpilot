import { z } from "zod";
import type { Catalogue } from "./parse";

export const FIELDS = [
  { key: "name", label: "Product name", required: true },
  { key: "brand", label: "Brand" },
  { key: "model", label: "Model" },
  { key: "sku", label: "SKU" },
  { key: "category", label: "Category" },
  { key: "description", label: "Description" },
  { key: "price", label: "Price" },
  { key: "currency", label: "Currency" },
  { key: "storage", label: "Storage capacity" },
  { key: "condition", label: "Condition" },
  { key: "warranty", label: "Warranty" },
  { key: "availability", label: "Availability" },
  { key: "url", label: "Product URL" },
] as const;

export type FieldKey = (typeof FIELDS)[number]["key"];
/** Standard field -> column position. Positions, not names, because names can repeat. */
export type Mapping = Partial<Record<FieldKey, number>>;

export const mappingSchema = (columnCount: number) => {
  const column = z.number().int().min(0).max(columnCount - 1, "That column does not exist.");
  const shape = Object.fromEntries(FIELDS.map((f) => [f.key, column.optional()]));
  return z.strictObject({ ...shape, name: z.number({ error: "Choose the column that holds the product name." }).int().min(0).max(columnCount - 1) });
};

export interface Issue { level: "error" | "warning"; message: string; rows?: number[] }

// Digits with optional thousands commas and decimals, optionally marked ₦, NGN, N, $ or USD.
const PRICE = /^\s*(?:₦|NGN|N|\$|USD)?\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?\s*$/i;

function isWebAddress(value: string): boolean {
  try {
    return ["http:", "https:"].includes(new URL(value.trim()).protocol);
  } catch {
    return false;
  }
}

/** Reports problems. It never changes the catalogue. */
export function validateMapping(catalogue: Catalogue, mapping: Mapping): Issue[] {
  const issues: Issue[] = [];
  const parsed = mappingSchema(catalogue.columnCount).safeParse(mapping);
  if (!parsed.success)
    issues.push(...parsed.error.issues.map((i) => ({ level: "error" as const, message: i.message })));
  if (catalogue.warnings.some((w) => w.row !== undefined && w.serious))
    issues.push({ level: "error", message: "The file has a broken quotation mark. Fix it before continuing." });

  const used = new Map<number, string[]>();
  for (const field of FIELDS) {
    const column = mapping[field.key];
    if (column === undefined) continue;
    used.set(column, [...(used.get(column) ?? []), field.label]);

    const missing: number[] = [];
    const odd: number[] = [];
    for (const row of catalogue.rows) {
      const value = row.cells[column] ?? "";
      if (value.trim() === "") missing.push(row.number);
      else if (field.key === "price" && !PRICE.test(value)) odd.push(row.number);
      else if (field.key === "url" && !isWebAddress(value)) odd.push(row.number);
    }
    if (missing.length)
      issues.push({ level: "warning", message: `${field.label} is empty in ${missing.length} row(s).`, rows: missing });
    if (odd.length)
      issues.push({
        level: "warning",
        message: field.key === "price"
          ? `Price is not a plain amount in ${odd.length} row(s).`
          : `Product URL is not a full web address in ${odd.length} row(s).`,
        rows: odd,
      });
  }
  for (const labels of used.values()) {
    if (labels.length > 1)
      issues.push({ level: "warning", message: `One column is used for ${labels.join(" and ")}. Check this is intended.` });
  }
  if (mapping.price !== undefined && mapping.currency === undefined)
    issues.push({ level: "warning", message: "No currency column is mapped. No currency will be assumed." });
  return issues;
}
