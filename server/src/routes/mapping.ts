import { Router } from "express";
import { z } from "zod";
import { CSV_LIMITS } from "../csv/limits";
import { getFieldDefinitions } from "../mapping/fields";
import { suggestMapping } from "../mapping/suggestMapping";
import type { MappingSuggestResponse } from "../mapping/types";

export const mappingRouter = Router();

const suggestBody = z.object({
  headers: z.array(z.string().max(200)).min(1).max(CSV_LIMITS.maxColumns),
});

// Receives only the column headers, never product rows.
mappingRouter.post("/mapping/suggest", (req, res) => {
  const parsed = suggestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "invalid_request",
      message: `Send JSON like {"headers": [...]} with 1 to ${CSV_LIMITS.maxColumns} headers.`,
    });
    return;
  }

  const response: MappingSuggestResponse = {
    fields: getFieldDefinitions(),
    suggestions: suggestMapping(parsed.data.headers),
  };
  res.json(response);
});
