import type { FieldId } from "../mapping/types";
import type { SourceFacts } from "./types";

const tidy = (value: string) => value.trim().replace(/\s+/g, " ");

/** Builds the seller's own facts for one row (whitespace tidied for display only). Prices and stock are never included. */
export function extractFacts(cells: string[], mapping: (FieldId | null)[]): SourceFacts {
  const value = (field: FieldId) => {
    const column = mapping.indexOf(field);
    return column === -1 ? "" : cells[column];
  };
  return {
    productName: tidy(value("productName")),
    brand: tidy(value("brand")),
    model: tidy(value("model")),
    category: tidy(value("category")),
    storage: tidy(value("storage")),
    condition: tidy(value("condition")),
    warranty: tidy(value("warranty")),
    description: value("description").trim(),
    reference: value("sku").trim(),
  };
}
