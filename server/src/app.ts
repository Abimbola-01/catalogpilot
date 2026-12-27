import express from "express";
import type { HealthResponse } from "@catalogpilot/shared";
import { errorHandler, notFound } from "./errors.js";

export const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "catalogpilot-api" } satisfies HealthResponse);
});

app.use(notFound);
app.use(errorHandler);
