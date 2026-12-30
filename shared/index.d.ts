export interface HealthResponse { status: "ok"; service: "catalogpilot-api" }
export interface ApiError { error: { message: string; details?: string[] } }

export type ContentKind = "title" | "description" | "seoTitle" | "metaDescription" | "whatsapp" | "social";
export type FactKey = "name" | "brand" | "model" | "category" | "description" | "price" | "currency"
  | "storage" | "condition" | "warranty" | "availability";
export type ProductFacts = Partial<Record<FactKey, string>>;

export interface GenerateRequest { product: ProductFacts; kinds: ContentKind[] }
export interface Suggestion {
  kind: ContentKind;
  text: string;
  /** Claims the supplied facts do not support. Any entry means: do not use as it is. */
  problems: string[];
  /** Advice only, such as length. */
  notes: string[];
}
export interface GenerateResponse {
  status: "ok" | "needs_review";
  original: ProductFacts;
  suggestions: Suggestion[];
  warnings: string[];
  provider: string;
  usage?: { inputTokens: number; outputTokens: number };
}
export interface AiStatus { configured: boolean; provider: string; model?: string }
