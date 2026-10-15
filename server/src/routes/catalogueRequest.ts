import type { Request, Response } from "express";
import { parseCsvDocument, type ParsedCsv } from "../csv/parseCsv";
import { getCsvText, sendCsvLimitError } from "../csv/requestBody";
import type { FieldId } from "../mapping/types";
import { parseMappingParam, validateMapping } from "../mapping/validateMapping";

/**
 * Shared by routes that take the CSV text (body) and the confirmed mapping (?mapping=...).
 * Sends the error response itself and returns undefined when the request is not usable.
 */
export function readCatalogueRequest(
  req: Request,
  res: Response,
): { doc: ParsedCsv; mapping: (FieldId | null)[] } | undefined {
  const text = getCsvText(req, res);
  if (text === undefined) return undefined;

  const parsedMapping = parseMappingParam(req.query.mapping);
  if (!parsedMapping.ok) {
    res.status(400).json({ error: "invalid_mapping", message: parsedMapping.message });
    return undefined;
  }

  let doc: ParsedCsv;
  try {
    doc = parseCsvDocument(text);
  } catch (err) {
    if (sendCsvLimitError(err, res)) return undefined;
    throw err;
  }

  const check = validateMapping(parsedMapping.value, doc.headers.length);
  if (!check.ok) {
    res.status(400).json({ error: "invalid_mapping", message: check.message });
    return undefined;
  }

  return { doc, mapping: parsedMapping.value };
}
