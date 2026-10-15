import type { GeneratedContent, ProviderInfo } from "./types";

/** What an AI provider is allowed to see. No price, stock, SKU or customer data, and personal details are removed. */
export interface ProviderInput {
  productName: string;
  brand: string;
  model: string;
  category: string;
  storage: string;
  condition: string;
  warranty: string;
  description: string;
}

export interface ProviderOptions {
  whatsappCaption: boolean;
}

export interface ContentProvider {
  info: ProviderInfo;
  generate(input: ProviderInput, options: ProviderOptions): Promise<GeneratedContent>;
}

/** `fatal` errors (for example a rejected API key) stop the whole batch; others affect only one product. */
export class ProviderError extends Error {
  constructor(
    message: string,
    public readonly fatal = false,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}
