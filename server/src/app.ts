import express from "express";
import type { AiStatus, HealthResponse } from "@catalogpilot/shared";
import { generateContent, generateRequestSchema } from "./ai/generate.js";
import { createProvider } from "./ai/index.js";
import { createLimiter } from "./ai/limits.js";
import { AiError, type AiProvider } from "./ai/provider.js";
import { config, type Config } from "./config.js";
import { errorHandler, notFound, validateBody } from "./errors.js";

export function createApp(settings: Config = config, provider: AiProvider | undefined = createProvider(settings)) {
  const app = express();
  const limit = createLimiter(settings.AI_REQUESTS_PER_MINUTE, settings.AI_REQUESTS_PER_DAY);
  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "catalogpilot-api" } satisfies HealthResponse);
  });
  app.get("/api/ai/status", (_req, res) => {
    res.json({ configured: !!provider, provider: provider?.name ?? "none", model: provider?.model } satisfies AiStatus);
  });
  // One product per request, so bulk work stays visible and stoppable in the browser.
  app.post("/api/ai/generate", validateBody(generateRequestSchema), async (req, res) => {
    if (!provider) throw new AiError(503, "AI is not set up on the server. See docs/DEPLOYMENT.md.");
    limit();
    res.json(await generateContent(provider, req.body, {
      timeoutMs: settings.AI_TIMEOUT_MS, maxOutputTokens: settings.AI_MAX_OUTPUT_TOKENS,
    }));
  });

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
