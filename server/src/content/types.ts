// Types shared with the client via type-only imports. Keep this file free of runtime code.

/** The seller's own data for one product (whitespace tidied for display only). Prices, stock and customer data are never included. */
export interface SourceFacts {
  productName: string;
  brand: string;
  model: string;
  category: string;
  storage: string;
  condition: string;
  warranty: string;
  description: string;
  /** The seller's SKU, shown for identification only. It is never sent to an AI provider. */
  reference: string;
}

export interface GeneratedContent {
  title: string;
  description: string;
  seoTitle: string;
  metaDescription: string;
  /** Empty unless a WhatsApp caption was requested. */
  whatsappCaption: string;
}

export type ContentField = keyof GeneratedContent;

export type ContentFlagCode =
  | "number_not_in_source"
  | "model_not_in_source"
  | "price_mentioned"
  | "condition_claim"
  | "warranty_claim"
  | "availability_or_delivery_claim"
  | "unverifiable_claim"
  | "too_long"
  | "empty_field";

export interface ContentFlag {
  code: ContentFlagCode;
  field: ContentField;
  message: string;
  /** The words that triggered the flag. */
  text: string;
}

export interface ProviderInfo {
  id: string;
  label: string;
  /** False for the template writer, which uses no AI. */
  isAi: boolean;
}

export interface ContentItem {
  /** Spreadsheet-style row number: the header is row 1. */
  row: number;
  facts: SourceFacts;
  content: GeneratedContent | null;
  flags: ContentFlag[];
  /** Set when this product could not be written (the rest of the batch is unaffected). */
  error?: string;
}

export interface ContentGenerateResponse {
  provider: ProviderInfo;
  /** Products that can be written (aligned rows with a product name). */
  totalEligible: number;
  offset: number;
  maxPerRequest: number;
  items: ContentItem[];
}

export interface ContentCheckResponse {
  flags: ContentFlag[];
}
