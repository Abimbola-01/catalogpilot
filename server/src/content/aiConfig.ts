import { z } from "zod";
import { createAnthropicProvider } from "./anthropicProvider";
import type { ContentProvider } from "./provider";
import { createTemplateProvider } from "./templateProvider";

/** An empty value in .env (for example "ANTHROPIC_API_KEY=") counts as not set. */
const optionalText = z.preprocess((value) => (value === "" ? undefined : value), z.string().min(1).optional());

const aiSchema = z
  .object({
    AI_PROVIDER: z.enum(["template", "anthropic"]).default("template"),
    ANTHROPIC_API_KEY: optionalText,
    AI_MODEL: z.preprocess((value) => (value === "" ? undefined : value), z.string().min(1).default("claude-haiku-5-5")),
    AI_MAX_ROWS_PER_REQUEST: z.coerce.number().int().min(1).max(25).default(10),
    AI_DAILY_ROW_LIMIT: z.coerce.number().int().min(1).max(100_000).default(200),
  })
  .superRefine((env, ctx) => {
    if (env.AI_PROVIDER === "anthropic" && !env.ANTHROPIC_API_KEY) {
      ctx.addIssue({ code: "custom", path: ["ANTHROPIC_API_KEY"], message: "ANTHROPIC_API_KEY is required when AI_PROVIDER=anthropic" });
    }
  });

export type AiConfig = z.infer<typeof aiSchema>;

/** Validates the AI settings once at startup. Throws a readable error if they are wrong. Never logs the key. */
export function loadAiConfig(env: NodeJS.ProcessEnv = process.env): AiConfig {
  return aiSchema.parse(env);
}

export function createProvider(config: AiConfig): ContentProvider {
  if (config.AI_PROVIDER === "anthropic") {
    return createAnthropicProvider({ apiKey: config.ANTHROPIC_API_KEY!, model: config.AI_MODEL });
  }
  return createTemplateProvider();
}
