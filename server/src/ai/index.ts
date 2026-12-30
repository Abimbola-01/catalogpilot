import type { Config } from "../config.js";
import { anthropicProvider, mockProvider, openAiCompatibleProvider } from "./adapters.js";
import type { AiProvider } from "./provider.js";

/** The only place that knows which AI services exist. */
export function createProvider(config: Config): AiProvider | undefined {
  if (config.AI_PROVIDER === "none") return undefined;
  if (config.AI_PROVIDER === "mock") return mockProvider();
  const options = { apiKey: config.AI_API_KEY!, model: config.AI_MODEL!, baseUrl: config.AI_BASE_URL };
  return config.AI_PROVIDER === "anthropic" ? anthropicProvider(options) : openAiCompatibleProvider(options);
}
