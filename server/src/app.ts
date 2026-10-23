import express, { type NextFunction, type Request, type Response } from "express";
import { createTemplateProvider } from "./content/templateProvider";
import type { ContentProvider } from "./content/provider";
import { createContentRouter } from "./routes/content";
import { csvRouter } from "./routes/csv";
import { duplicatesRouter } from "./routes/duplicates";
import { exportRouter } from "./routes/export";
import { healthRouter } from "./routes/health";
import { mappingRouter } from "./routes/mapping";
import { reviewRouter } from "./routes/review";
import { tidyRouter } from "./routes/tidy";
import { validationRouter } from "./routes/validation";

/** Builds the Express app without starting a server, so tests can use it directly. */
export interface AppOptions {
  /** Who writes product content. Defaults to the template writer, which uses no AI and needs no key. */
  provider?: ContentProvider;
  maxRowsPerRequest?: number;
  dailyRowLimit?: number;
}

export function createApp(options: AppOptions = {}) {
  const app = express();

  app.disable("x-powered-by");
  // The export route reads a large JSON body with its own parser, so it must be mounted before the 100 KB one below.
  app.use("/api", exportRouter);
  app.use(express.json({ limit: "100kb" }));

  app.use("/api", healthRouter);
  app.use("/api", csvRouter);
  app.use("/api", mappingRouter);
  app.use("/api", validationRouter);
  app.use("/api", reviewRouter);
  app.use("/api", duplicatesRouter);
  app.use("/api", tidyRouter);
  app.use(
    "/api",
    createContentRouter({
      provider: options.provider ?? createTemplateProvider(),
      maxRowsPerRequest: options.maxRowsPerRequest ?? 10,
      dailyRowLimit: options.dailyRowLimit ?? 200,
    }),
  );

  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({ error: "not_found" });
  });

  // Never leak internal error details. Body-parser errors carry an HTTP status we can safely map.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status =
      typeof err === "object" && err !== null && "status" in err && typeof err.status === "number"
        ? err.status
        : 500;

    if (status === 413) {
      res.status(413).json({ error: "payload_too_large", message: "The file is too large." });
      return;
    }
    if (status >= 400 && status < 500) {
      res.status(status).json({ error: "bad_request", message: "The request could not be read." });
      return;
    }

    console.error("Unhandled error:", err instanceof Error ? err.message : "unknown");
    res.status(500).json({ error: "internal_error" });
  });

  return app;
}
