import { readFileSync } from "node:fs";
import { join } from "node:path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";
import { ProviderError, type ContentProvider, type ProviderInput } from "./content/provider";
import type { GeneratedContent } from "./content/types";

const sample = readFileSync(join(__dirname, "../../sample-data/messy-gadgets.csv"), "utf8");
const mapping = "sku,productName,brand,category,price,storage,condition,warranty,stock,description";
const post = (app: ReturnType<typeof createApp>, query: string, body = sample) =>
  request(app).post(`/api/content/generate?mapping=${mapping}${query}`).set("Content-Type", "text/csv").send(body);

const content = (over: Partial<GeneratedContent> = {}): GeneratedContent => ({
  title: "Samsung Galaxy A14",
  description: "Samsung Galaxy A14 64GB.",
  seoTitle: "Samsung Galaxy A14",
  metaDescription: "Samsung Galaxy A14 64GB.",
  whatsappCaption: "",
  ...over,
});
const fakeProvider = (generate: ContentProvider["generate"], isAi = true): ContentProvider => ({
  info: { id: "fake", label: "Fake AI", isAi },
  generate,
});

describe("POST /api/content/generate (template writer)", () => {
  const app = createApp();

  it("writes a page of drafts and reports how many products can be written", async () => {
    const res = await post(app, "");
    expect(res.status).toBe(200);
    expect(res.body.provider).toEqual({ id: "template", label: "Template draft (no AI)", isAi: false });
    expect(res.body.totalEligible).toBe(14); // two shifted rows are not eligible
    expect(res.body.items).toHaveLength(10);
    expect(res.body.items[0].row).toBe(2);
    expect(res.body.maxPerRequest).toBe(10);
  });

  it("pages through the rest with offset", async () => {
    const res = await post(app, "&offset=10");
    expect(res.body.items.map((i: { row: number }) => i.row)).toEqual([13, 16, 17, 18]);
  });

  it("returns the original facts without price, stock or anything else outside the snapshot", async () => {
    const res = await post(app, "&limit=1");
    expect(res.body.items[0].facts).toEqual({
      productName: "iphone 13 128gb black",
      brand: "Apple",
      model: "",
      category: "Phones",
      storage: "128GB",
      condition: "UK used",
      warranty: "3 months",
      description: "clean phone",
      reference: "IP13-128-BLK",
    });
    expect(JSON.stringify(res.body)).not.toContain("585");
  });

  it("writes WhatsApp captions only when asked", async () => {
    expect((await post(app, "&limit=1")).body.items[0].content.whatsappCaption).toBe("");
    expect((await post(app, "&limit=1&captions=whatsapp")).body.items[0].content.whatsappCaption).toContain("Interested?");
  });

  it("rejects bad paging with 400, wrong types with 415 and bad mappings with 400", async () => {
    expect((await post(app, "&limit=11")).status).toBe(400);
    expect((await post(app, "&limit=0")).status).toBe(400);
    expect((await post(app, "&offset=abc")).status).toBe(400);
    expect((await request(app).post(`/api/content/generate?mapping=${mapping}`).send({ a: 1 })).status).toBe(415);
    expect((await request(app).post("/api/content/generate?mapping=sku").set("Content-Type", "text/csv").send(sample)).status).toBe(400);
  });
});

describe("POST /api/content/generate (provider behaviour)", () => {
  it("flags invented specs, prices, claims and delivery promises from a careless writer", async () => {
    const app = createApp({
      provider: fakeProvider(async () =>
        content({ description: "Samsung Galaxy A14 5G with 6.7 inch screen for \u20A6150,000. 100% genuine, free delivery!" }),
      ),
    });
    const res = await post(app, "&limit=1");
    const codes = res.body.items[0].flags.map((f: { code: string }) => f.code);
    expect(codes).toEqual(expect.arrayContaining(["number_not_in_source", "price_mentioned", "unverifiable_claim", "availability_or_delivery_claim"]));
  });

  it("sends the provider only the allowed fields, with contact details removed", async () => {
    const seen: ProviderInput[] = [];
    const app = createApp({ provider: fakeProvider(async (input) => (seen.push(input), content())) });
    const csv = 'SKU,Name,Brand,Price,Stock,Description\nSKU-9,Phone X,Acme,100,5,"Call 08031234567 or email a@b.com"\n';
    const res = await request(app)
      .post("/api/content/generate?mapping=sku,productName,brand,price,stock,description")
      .set("Content-Type", "text/csv")
      .send(csv);
    expect(res.status).toBe(200);
    expect(Object.keys(seen[0]).sort()).toEqual(["brand", "category", "condition", "description", "model", "productName", "storage", "warranty"]);
    expect(seen[0].description).toBe("Call [phone removed] or email [email removed]");
    expect(JSON.stringify(seen)).not.toMatch(/SKU-9|"100"|"5"/);
  });

  it("reports one failed product without losing the rest", async () => {
    let calls = 0;
    const app = createApp({
      provider: fakeProvider(async () => {
        calls += 1;
        if (calls === 2) throw new ProviderError("The AI returned an answer that could not be read.");
        return content();
      }),
    });
    const res = await post(app, "&limit=4");
    expect(res.status).toBe(200);
    const failed = res.body.items.filter((i: { error?: string }) => i.error);
    expect(failed).toHaveLength(1);
    expect(failed[0].content).toBeNull();
    expect(res.body.items.filter((i: { content: unknown }) => i.content)).toHaveLength(3);
  });

  it("turns an unexpected provider crash into a generic per-product message", async () => {
    const app = createApp({ provider: fakeProvider(async () => { throw new Error("secret internal detail sk-123"); }) });
    const res = await post(app, "&limit=1");
    expect(res.status).toBe(200);
    expect(res.body.items[0].error).toBe("Could not write content for this product.");
    expect(JSON.stringify(res.body)).not.toContain("sk-123");
  });

  it("stops with 502 when the provider rejects the key", async () => {
    const app = createApp({ provider: fakeProvider(async () => { throw new ProviderError("The AI provider rejected the server's API key.", true); }) });
    const res = await post(app, "&limit=3");
    expect(res.status).toBe(502);
    expect(res.body.error).toBe("provider_error");
  });

  it("enforces the daily limit for AI providers but not for the template writer", async () => {
    const ai = createApp({ provider: fakeProvider(async () => content()), dailyRowLimit: 5 });
    expect((await post(ai, "&limit=3")).status).toBe(200);
    const blocked = await post(ai, "&limit=3");
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toBe("daily_limit_reached");
    expect((await post(ai, "&limit=2")).status).toBe(200);

    const template = createApp({ dailyRowLimit: 1 });
    expect((await post(template, "&limit=5")).status).toBe(200);
    expect((await post(template, "&limit=5")).status).toBe(200);
  });

  it("does not echo file contents in error responses", async () => {
    const res = await post(createApp(), "", "SECRET-VALUE,x\n1,2\n");
    expect(JSON.stringify(res.body)).not.toContain("SECRET-VALUE");
  });
});

describe("POST /api/content/check", () => {
  const app = createApp();
  const facts = { productName: "Samsung Galaxy A14 64GB", brand: "Samsung", model: "", category: "Phones", storage: "64GB", condition: "Brand new", warranty: "", description: "", reference: "" };

  it("checks edited text against the product facts", async () => {
    const res = await request(app).post("/api/content/check").send({ facts, content: content({ description: "Comes with a 2 year warranty and 128GB." }) });
    expect(res.status).toBe(200);
    const codes = res.body.flags.map((f: { code: string }) => f.code);
    expect(codes).toEqual(expect.arrayContaining(["warranty_claim", "number_not_in_source"]));
  });

  it("returns no flags for faithful text", async () => {
    const res = await request(app).post("/api/content/check").send({ facts, content: content() });
    expect(res.body.flags).toEqual([]);
  });

  it("rejects missing, malformed or oversized input with 400", async () => {
    for (const body of [{}, { facts }, { facts, content: { title: "x" } }, { facts, content: content({ title: "x".repeat(5001) }) }]) {
      expect((await request(app).post("/api/content/check").send(body)).status).toBe(400);
    }
  });
});
