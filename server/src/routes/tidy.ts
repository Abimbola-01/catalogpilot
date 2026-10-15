import { Router, type Response } from "express";
import { csvBodyParser } from "../csv/requestBody";
import { previewTidyUps, suggestTidyUps, TidyChoiceError } from "../tidy/tidy";
import { readCatalogueRequest } from "./catalogueRequest";

export const tidyRouter = Router();

/** Reads "?name=a,b,c" as a list; a missing or empty value means nothing was chosen. */
function readList(value: unknown): string[] | undefined {
  if (value === undefined || value === "") return [];
  if (typeof value !== "string" || value.length > 2000) return undefined;
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

const invalidChoice = (res: Response, message: string) =>
  res.status(400).json({ error: "invalid_choice", message });

// What could be tidied. Same request shape as the other reports. Changes nothing.
tidyRouter.post("/tidy/suggest", csvBodyParser, (req, res) => {
  const request = readCatalogueRequest(req, res);
  if (!request) return;
  res.json(suggestTidyUps(request.doc, request.mapping));
});

// What the chosen tidy-ups would change: ?spaces=productName,brand&spelling=brand.0,category.0
tidyRouter.post("/tidy/preview", csvBodyParser, (req, res) => {
  const request = readCatalogueRequest(req, res);
  if (!request) return;

  const spaces = readList(req.query.spaces);
  const spelling = readList(req.query.spelling);
  if (spaces === undefined || spelling === undefined) {
    invalidChoice(res, "The tidy-up choices could not be read.");
    return;
  }

  try {
    res.json(previewTidyUps(request.doc, request.mapping, { spaces, spelling }));
  } catch (err) {
    if (err instanceof TidyChoiceError) {
      invalidChoice(res, err.message);
      return;
    }
    throw err;
  }
});
