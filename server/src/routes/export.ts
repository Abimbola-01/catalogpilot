import express, { Router } from "express";
import { z } from "zod";
import { CSV_LIMITS } from "../csv/limits";
import { parseCsvDocument } from "../csv/parseCsv";
import { sendCsvLimitError } from "../csv/requestBody";
import { buildExport, ExportInputError } from "../export/buildExport";
import { parseMappingParam, validateMapping } from "../mapping/validateMapping";
import { TidyChoiceError } from "../tidy/tidy";

export const exportRouter = Router();

const text = z.string().max(5000);
const contentSchema = z.object({ title: text, description: text, seoTitle: text, metaDescription: text, whatsappCaption: text });
const bodySchema = z.object({
  csv: z.string().min(1),
  mapping: z.array(z.string().max(40).nullable()).min(1).max(CSV_LIMITS.maxColumns),
  tidy: z.object({ spaces: z.array(z.string().max(40)).max(20), spelling: z.array(z.string().max(60)).max(200) }),
  reviews: z
    .array(
      z.object({
        row: z.number().int().min(2).max(1_000_000),
        status: z.enum(["approved", "rejected", "pending"]),
        writtenBy: z.string().max(200).optional(),
        content: contentSchema.optional(),
      }),
    )
    .max(CSV_LIMITS.maxRows),
  note: z
    .object({
      customerName: z.string().max(100).optional(),
      senderName: z.string().max(100).optional(),
      packageName: z.string().max(100).optional(),
      feedbackLink: z.string().max(300).optional(),
    })
    .optional(),
});

// The only route with a large JSON body (the file plus approved text), so it has its own parser.
// It is mounted before the app-wide 100 KB JSON parser.
exportRouter.post("/export", express.json({ limit: "16mb" }), (req, res) => {
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_request", message: "The export request could not be read." });
    return;
  }
  const { csv, mapping, tidy, reviews, note } = parsed.data;

  if (Buffer.byteLength(csv, "utf8") > CSV_LIMITS.maxBytes) {
    res.status(413).json({ error: "payload_too_large", message: "The file is too large." });
    return;
  }
  const parsedMapping = parseMappingParam(mapping.map((field) => field ?? "").join(","));
  if (!parsedMapping.ok) {
    res.status(400).json({ error: "invalid_mapping", message: parsedMapping.message });
    return;
  }

  try {
    const doc = parseCsvDocument(csv);
    const check = validateMapping(parsedMapping.value, doc.headers.length);
    if (!check.ok) {
      res.status(400).json({ error: "invalid_mapping", message: check.message });
      return;
    }
    res.json(buildExport(doc, parsedMapping.value, { tidy, reviews, note }));
  } catch (err) {
    if (sendCsvLimitError(err, res)) return;
    if (err instanceof ExportInputError || err instanceof TidyChoiceError) {
      res.status(400).json({ error: "invalid_export", message: err.message });
      return;
    }
    throw err;
  }
});
