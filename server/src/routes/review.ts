import { Router } from "express";
import { csvBodyParser } from "../csv/requestBody";
import { reviewCatalogue } from "../review/review";
import { readCatalogueRequest } from "./catalogueRequest";

export const reviewRouter = Router();

// Same request shape as the validation report. Flags quality problems only; changes nothing.
reviewRouter.post("/review/report", csvBodyParser, (req, res) => {
  const request = readCatalogueRequest(req, res);
  if (!request) return;
  res.json(reviewCatalogue(request.doc, request.mapping));
});
