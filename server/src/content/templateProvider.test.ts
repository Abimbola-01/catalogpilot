import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createApp } from "../app";
import request from "supertest";
import { checkContent } from "./safeguards";
import { createTemplateProvider, truncateWords } from "./templateProvider";

const provider = createTemplateProvider();
const input = { productName: "iphone 13 128gb black", brand: "Apple", model: "", category: "Phones", storage: "128GB", condition: "UK used", warranty: "3 months", description: "" };

describe("truncateWords", () => {
  it("cuts at a word boundary and never exceeds the limit", () => {
    expect(truncateWords("short", 60)).toBe("short");
    const cut = truncateWords("Apple iphone 13 128gb black (UK used) in great shape today", 30);
    expect(cut.length).toBeLessThanOrEqual(30);
    expect(cut).toBe("Apple iphone 13 128gb black");
  });
});

describe("template provider", () => {
  it("is labelled as not using AI", () => {
    expect(provider.info).toEqual({ id: "template", label: "Template draft (no AI)", isAi: false });
  });

  it("builds a factual draft from the seller's fields only", async () => {
    const content = await provider.generate(input, { whatsappCaption: false });
    expect(content.title).toBe("Apple iphone 13 128gb black (UK used)");
    expect(content.description).toBe("Apple iphone 13 128gb black. Condition: UK used. Storage: 128GB. Warranty: 3 months. Category: Phones.");
    expect(content.whatsappCaption).toBe("");
  });

  it("does not repeat the brand or storage already in the name and never copies the seller's own description", async () => {
    const content = await provider.generate(
      { ...input, productName: "Apple iPhone 13 128 GB", description: "100% genuine! Call 08031234567" },
      { whatsappCaption: false },
    );
    expect(content.title).toBe("Apple iPhone 13 128 GB (UK used)");
    expect(JSON.stringify(content)).not.toMatch(/genuine|0803/);
  });

  it("does not repeat the condition in the meta description (it is already in the title)", async () => {
    const content = await provider.generate(input, { whatsappCaption: false });
    expect(content.metaDescription).toBe("Apple iphone 13 128gb black (UK used). Warranty: 3 months. Send us a message to order.");
    expect((content.metaDescription.match(/UK used/g) ?? []).length).toBe(1);
  });

  it("writes a WhatsApp caption only when asked", async () => {
    const content = await provider.generate(input, { whatsappCaption: true });
    expect(content.whatsappCaption).toBe(
      "Apple iphone 13 128gb black (UK used)\nCondition: UK used\nStorage: 128GB\nWarranty: 3 months\nInterested? Send us a message.",
    );
  });

  it("keeps the SEO title and meta description within their limits", async () => {
    const long = { ...input, productName: "Samsung Galaxy Book Pro 360 Convertible Laptop With S Pen Included In The Box Extra Long Name" };
    const content = await provider.generate(long, { whatsappCaption: false });
    expect(content.seoTitle.length).toBeLessThanOrEqual(60);
    expect(content.metaDescription.length).toBeLessThanOrEqual(155);
  });

  it("produces text that passes every safeguard for all 14 usable rows of the sample file", async () => {
    const csv = readFileSync(join(__dirname, "../../../sample-data/messy-gadgets.csv"), "utf8");
    const mapping = "sku,productName,brand,category,price,storage,condition,warranty,stock,description";
    const res = await request(createApp()).post(`/api/content/generate?mapping=${mapping}&limit=10`).set("Content-Type", "text/csv").send(csv);
    const second = await request(createApp()).post(`/api/content/generate?mapping=${mapping}&offset=10&limit=10`).set("Content-Type", "text/csv").send(csv);
    const items = [...res.body.items, ...second.body.items];
    expect(items).toHaveLength(14);
    for (const item of items) {
      expect(item.error).toBeUndefined();
      expect(checkContent(item.facts, item.content), `row ${item.row}`).toEqual([]);
    }
  });
});
