// Types shared with the client via type-only imports. Keep this file free of runtime code and imports.

export type FieldId =
  | "productName"
  | "sku"
  | "brand"
  | "model"
  | "category"
  | "price"
  | "storage"
  | "condition"
  | "warranty"
  | "stock"
  | "description";

export type Confidence = "high" | "medium" | "none";

export interface FieldDefinition {
  id: FieldId;
  label: string;
  required: boolean;
  help: string;
}

export interface ColumnSuggestion {
  columnIndex: number;
  /** The header exactly as it appears in the file. */
  header: string;
  /** Suggested CatalogPilot field, or null when no safe suggestion exists. */
  fieldId: FieldId | null;
  /** high = exact header match; medium = partial match, please check; none = no suggestion. */
  confidence: Confidence;
}

export interface MappingSuggestResponse {
  fields: FieldDefinition[];
  suggestions: ColumnSuggestion[];
}
