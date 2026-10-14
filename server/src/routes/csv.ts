import express, { Router } from "express";
import { CSV_LIMITS } from "../csv/limits";
import { CsvLimitError, parseCsvPreview } from "../csv/parseCsv";

export const csvRouter = Router();

// The browser sends the raw CSV text as the request body (Content-Type: text/csv).
// This avoids a multipart-upload dependency while files are small (see docs/DECISIONS.md D7).
csvRouter.post(
  "/csv/preview",
  express.text({ type: ["text/csv", "text/plain"], limit: CSV_LIMITS.maxBytes }),
  (req, res) => {
    if (!req.is(["text/csv", "text/plain"])) {
      res.status(415).json({
        error: "unsupported_media_type",
        message: "Send the file contents with Content-Type: text/csv.",
      });
      return;
    }

    const body = typeof req.body === "string" ? req.body : "";

    try {
      res.json(parseCsvPreview(body));
    } catch (err) {
      if (err instanceof CsvLimitError) {
        const status = err.code === "empty_file" || err.code === "no_data_rows" ? 400 : 422;
        res.status(status).json({ error: err.code, message: err.message, limit: err.limit });
        return;
      }
      throw err;
    }
  },
);
