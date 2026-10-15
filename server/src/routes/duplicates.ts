import { Router } from "express";
import { csvBodyParser } from "../csv/requestBody";
import { findDuplicateCandidates } from "../duplicates/duplicates";
import { readCatalogueRequest } from "./catalogueRequest";

export const duplicatesRouter = Router();

// Same request shape as the other reports. Groups possible duplicates for review; changes nothing.
duplicatesRouter.post("/duplicates/report", csvBodyParser, (req, res) => {
  const request = readCatalogueRequest(req, res);
  if (!request) return;
  res.json(findDuplicateCandidates(request.doc, request.mapping));
});
