import { Router } from "express";
import { parseCsvDocument } from "../csv/parseCsv";
import { csvBodyParser, getCsvText, sendCsvLimitError } from "../csv/requestBody";
import { parseMappingParam, validateMapping } from "../mapping/validateMapping";
import { validateCatalogue } from "../validation/validate";

export const validationRouter = Router();

// Body: the CSV text (Content-Type: text/csv). Query: ?mapping=sku,productName,,price (empty = ignored column).
validationRouter.post("/validation/report", csvBodyParser, (req, res) => {
  const text = getCsvText(req, res);
  if (text === undefined) return;

  const parsedMapping = parseMappingParam(req.query.mapping);
  if (!parsedMapping.ok) {
    res.status(400).json({ error: "invalid_mapping", message: parsedMapping.message });
    return;
  }

  try {
    const doc = parseCsvDocument(text);
    const check = validateMapping(parsedMapping.value, doc.headers.length);
    if (!check.ok) {
      res.status(400).json({ error: "invalid_mapping", message: check.message });
      return;
    }
    res.json(validateCatalogue(doc, parsedMapping.value));
  } catch (err) {
    if (sendCsvLimitError(err, res)) return;
    throw err;
  }
});
