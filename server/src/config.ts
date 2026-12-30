import { z } from "zod";

const optional = z.preprocess((v) => (v === "" ? undefined : v), z.string().optional());
const whole = (fallback: number, max: number) => z.coerce.number().int().min(1).max(max).default(fallback);

export const configSchema = z.object({
  PORT: whole(3001, 65535),
  AI_PROVIDER: z.enum(["none", "mock", "anthropic", "openai-compatible"]).default("none"),
  AI_API_KEY: optional,
  AI_MODEL: optional,
  AI_BASE_URL: z.preprocess((v) => (v === "" ? undefined : v), z.url({ protocol: /^https$/ }).optional()),
  AI_TIMEOUT_MS: whole(30_000, 120_000),
  AI_MAX_OUTPUT_TOKENS: whole(2000, 8000),
  AI_REQUESTS_PER_MINUTE: whole(20, 100),
  AI_REQUESTS_PER_DAY: whole(100, 5000),
}).superRefine((c, ctx) => {
  if (c.AI_PROVIDER === "none" || c.AI_PROVIDER === "mock") return;
  for (const key of ["AI_API_KEY", "AI_MODEL"] as const)
    if (!c[key]) ctx.addIssue({ code: "custom", path: [key], message: `${key} is required for this AI provider` });
});
export type Config = z.infer<typeof configSchema>;

export const config = configSchema.parse(process.env);
