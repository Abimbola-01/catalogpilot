import type { ErrorRequestHandler, RequestHandler } from "express";
import type { ApiError } from "@catalogpilot/shared";
import { z } from "zod";
import { AiError } from "./ai/provider.js";

/** Checks req.body against a schema before a route runs. */
export const validateBody = (schema: z.ZodType): RequestHandler => (req, _res, next) => {
  req.body = schema.parse(req.body);
  next();
};

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { message: "Not found" } } satisfies ApiError);
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof z.ZodError) {
    const details = err.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
    res.status(400).json({ error: { message: "Invalid request", details } } satisfies ApiError);
    return;
  }
  if (err instanceof AiError) {
    res.status(err.status).json({ error: { message: err.message } } satisfies ApiError);
    return;
  }
  const status = typeof err?.status === "number" && err.status < 500 ? err.status : 500;
  if (status === 500) console.error(err);
  const message = status === 500 ? "Something went wrong" : "Bad request";
  res.status(status).json({ error: { message } } satisfies ApiError);
};
