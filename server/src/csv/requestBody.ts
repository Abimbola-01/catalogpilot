import express, { type Request, type Response } from "express";
import { CSV_LIMITS } from "./limits";
import { CsvLimitError } from "./parseCsv";

/** Reads a raw text/csv request body, enforcing the upload size limit. */
export const csvBodyParser = express.text({ type: ["text/csv", "text/plain"], limit: CSV_LIMITS.maxBytes });

/** Returns the CSV text, or sends a 415 and returns undefined when the request is not CSV. */
export function getCsvText(req: Request, res: Response): string | undefined {
  if (!req.is(["text/csv", "text/plain"])) {
    res.status(415).json({
      error: "unsupported_media_type",
      message: "Send the file contents with Content-Type: text/csv.",
    });
    return undefined;
  }
  return typeof req.body === "string" ? req.body : "";
}

/** Sends a clean error for unusable files. Returns true if the error was handled. */
export function sendCsvLimitError(err: unknown, res: Response): boolean {
  if (!(err instanceof CsvLimitError)) return false;
  const status = err.code === "empty_file" || err.code === "no_data_rows" ? 400 : 422;
  res.status(status).json({ error: err.code, message: err.message, limit: err.limit });
  return true;
}
