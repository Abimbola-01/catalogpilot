import { Router } from "express";
import { csvBodyParser } from "../csv/requestBody";
import { validateCatalogue } from "../validation/validate";
import { readCatalogueRequest } from "./catalogueRequest";

export const validationRouter = Router();

// Body: the CSV text (Content-Type: text/csv). Query: ?mapping=sku,productName,,price (empty = ignored column).
validationRouter.post("/validation/report", csvBodyParser, (req, res) => {
  const request = readCatalogueRequest(req, res);
  if (!request) return;
  res.json(validateCatalogue(request.doc, request.mapping));
});
