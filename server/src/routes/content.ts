import { Router } from "express";
import { z } from "zod";
import { csvBodyParser } from "../csv/requestBody";
import { DailyLimit } from "../content/dailyLimit";
import { ProviderError, type ContentProvider, type ProviderInput } from "../content/provider";
import { redactPersonalData } from "../content/redact";
import { checkContent } from "../content/safeguards";
import type { ContentCheckResponse, ContentGenerateResponse, ContentItem, GeneratedContent, SourceFacts } from "../content/types";
import type { FieldId } from "../mapping/types";
import { readCatalogueRequest } from "./catalogueRequest";

export interface ContentRouterOptions {
  provider: ContentProvider;
  maxRowsPerRequest: number;
  dailyRowLimit: number;
}

const CONCURRENCY = 3;
const text = z.string().max(5000);
const checkBody = z.object({
  facts: z.object({
    productName: text, brand: text, model: text, category: text, storage: text, condition: text, warranty: text, description: text, reference: text,
  }),
  content: z.object({ title: text, description: text, seoTitle: text, metaDescription: text, whatsappCaption: text }),
});

/** Runs `fn` over the items a few at a time. Stops starting new work after the first failure. */
async function mapWithConcurrency<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  let failed = false;
  async function worker() {
    while (!failed) {
      const index = next++;
      if (index >= items.length) return;
      try {
        results[index] = await fn(items[index]);
      } catch (err) {
        failed = true;
        throw err;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

/** Only these fields are ever sent to a provider, with personal contact details removed. */
function toProviderInput(facts: SourceFacts): ProviderInput {
  return {
    productName: redactPersonalData(facts.productName),
    brand: redactPersonalData(facts.brand),
    model: redactPersonalData(facts.model),
    category: redactPersonalData(facts.category),
    storage: redactPersonalData(facts.storage),
    condition: redactPersonalData(facts.condition),
    warranty: redactPersonalData(facts.warranty),
    description: redactPersonalData(facts.description).slice(0, 1500),
  };
}

function readInteger(value: unknown, fallback: number, min: number, max: number): number | undefined {
  if (value === undefined || value === "") return fallback;
  if (typeof value !== "string" || !/^\d{1,7}$/.test(value)) return undefined;
  const number = Number(value);
  return number >= min && number <= max ? number : undefined;
}

export function createContentRouter(options: ContentRouterOptions): Router {
  const router = Router();
  const dailyLimit = new DailyLimit(options.dailyRowLimit);

  // Writes drafts for a page of products. Query: ?mapping=...&offset=0&limit=10&captions=whatsapp
  router.post("/content/generate", csvBodyParser, async (req, res) => {
    const request = readCatalogueRequest(req, res);
    if (!request) return;
    const { doc, mapping } = request;

    const offset = readInteger(req.query.offset, 0, 0, 1_000_000);
    const limit = readInteger(req.query.limit, options.maxRowsPerRequest, 1, options.maxRowsPerRequest);
    if (offset === undefined || limit === undefined) {
      res.status(400).json({ error: "invalid_request", message: `Use offset and a limit of 1 to ${options.maxRowsPerRequest}.` });
      return;
    }
    const whatsappCaption = req.query.captions === "whatsapp";

    const column = (field: FieldId) => mapping.indexOf(field);
    const nameColumn = column("productName");
    const eligible = doc.rows.filter((row) => row.cells.length === doc.headers.length && row.cells[nameColumn].trim() !== "");
    const page = eligible.slice(offset, offset + limit);

    if (options.provider.info.isAi && page.length > 0 && !dailyLimit.tryConsume(page.length)) {
      res.status(429).json({
        error: "daily_limit_reached",
        message: "The daily limit for AI-written products has been reached. It resets tomorrow (UTC), or the limit can be raised in the server settings.",
      });
      return;
    }

    const value = (cells: string[], field: FieldId) => (column(field) === -1 ? "" : cells[column(field)]);

    try {
      const items = await mapWithConcurrency(page, CONCURRENCY, async ({ rowNumber, cells }): Promise<ContentItem> => {
        const facts: SourceFacts = {
          productName: value(cells, "productName").trim().replace(/\s+/g, " "),
          brand: value(cells, "brand").trim().replace(/\s+/g, " "),
          model: value(cells, "model").trim().replace(/\s+/g, " "),
          category: value(cells, "category").trim().replace(/\s+/g, " "),
          storage: value(cells, "storage").trim().replace(/\s+/g, " "),
          condition: value(cells, "condition").trim().replace(/\s+/g, " "),
          warranty: value(cells, "warranty").trim().replace(/\s+/g, " "),
          description: value(cells, "description").trim(),
          reference: value(cells, "sku").trim(),
        };
        try {
          const raw = await options.provider.generate(toProviderInput(facts), { whatsappCaption });
          const content: GeneratedContent = {
            title: raw.title.trim(),
            description: raw.description.trim(),
            seoTitle: raw.seoTitle.trim(),
            metaDescription: raw.metaDescription.trim(),
            whatsappCaption: whatsappCaption ? raw.whatsappCaption.trim() : "",
          };
          return { row: rowNumber, facts, content, flags: checkContent(facts, content) };
        } catch (err) {
          if (err instanceof ProviderError && err.fatal) throw err;
          const message = err instanceof ProviderError ? err.message : "Could not write content for this product.";
          return { row: rowNumber, facts, content: null, flags: [], error: message };
        }
      });

      const response: ContentGenerateResponse = {
        provider: options.provider.info,
        totalEligible: eligible.length,
        offset,
        maxPerRequest: options.maxRowsPerRequest,
        items,
      };
      res.json(response);
    } catch (err) {
      if (err instanceof ProviderError) {
        res.status(502).json({ error: "provider_error", message: err.message });
        return;
      }
      throw err;
    }
  });

  // Checks text a person has edited against the same facts. Body: {"facts": {...}, "content": {...}}
  router.post("/content/check", (req, res) => {
    const parsed = checkBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "invalid_request", message: "Send the product facts and the text to check." });
      return;
    }
    const response: ContentCheckResponse = { flags: checkContent(parsed.data.facts, parsed.data.content) };
    res.json(response);
  });

  return router;
}
