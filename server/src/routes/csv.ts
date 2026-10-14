import { Router } from "express";
import { parseCsvPreview } from "../csv/parseCsv";
import { csvBodyParser, getCsvText, sendCsvLimitError } from "../csv/requestBody";

export const csvRouter = Router();

// The browser sends the raw CSV text as the request body (Content-Type: text/csv).
// This avoids a multipart-upload dependency while files are small (see docs/DECISIONS.md D7).
csvRouter.post("/csv/preview", csvBodyParser, (req, res) => {
  const text = getCsvText(req, res);
  if (text === undefined) return;

  try {
    res.json(parseCsvPreview(text));
  } catch (err) {
    if (sendCsvLimitError(err, res)) return;
    throw err;
  }
});
