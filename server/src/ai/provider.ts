/** Every AI service is used through this interface. To add one, implement it and register it in index.ts. */
export interface AiRequest {
  system: string;
  /** JSON text holding the product facts and wanted content kinds. */
  input: string;
  maxOutputTokens: number;
  signal: AbortSignal;
}
export interface AiResult { text: string; usage?: { inputTokens: number; outputTokens: number } }
export interface AiProvider {
  name: string;
  model?: string;
  generate(request: AiRequest): Promise<AiResult>;
}

/** An error whose message is safe to show to the user. */
export class AiError extends Error {
  constructor(public status: 429 | 502 | 503 | 504, message: string) { super(message); }
}
