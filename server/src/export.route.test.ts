import { readFileSync } from "node:fs";
import { join } from "node:path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";

const app = createApp();
const sample = readFileSync(join(__dirname, "../../sample-data/messy-gadgets.csv"), "utf8");
const mapping = ["sku", "productName", "brand", "category", "price", "storage", "condition", "warranty", "stock", "description"];
const body = (over: Record<string, unknown> = {}) => ({ csv: sample, mapping, tidy: { spaces: [], spelling: [] }, reviews: [], ...over });
const content = { title: "T", description: "D", seoTitle: "S", metaDescription: "M", whatsappCaption: "" };

describe("POST /api/export", () => {
  it("returns both files and a summary", async () => {
    const res = await request(app).post("/api/export").send(body());
    expect(res.status).toBe(200);
    expect(res.body.summary).toMatchObject({ totalRows: 16, exportedRows: 14, excludedRows: 2, approved: 0 });
    expect(res.body.catalogueFileName).toBe("catalogpilot-catalogue.csv");
    expect(res.body.reportFileName).toBe("catalogpilot-validation-report.csv");
    expect(res.body.catalogueCsv.charCodeAt(0)).toBe(0xfeff);
  });

  it("accepts a large body (the file plus approved text) that other routes would refuse", async () => {
    const rows = Array.from({ length: 4000 }, (_, i) => `Phone ${i} ${"x".repeat(100)}`).join("\n");
    const csv = `Name\n${rows}\n`;
    expect(csv.length).toBeGreaterThan(400_000);
    const res = await request(app).post("/api/export").send(body({ csv, mapping: ["productName"] }));
    expect(res.status).toBe(200);
    expect(res.body.summary.exportedRows).toBe(4000);
  });

  it("still limits JSON bodies on every other route to 100 KB", async () => {
    const res = await request(app).post("/api/content/check").send({ facts: {}, content: {}, filler: "x".repeat(200_000) });
    expect(res.status).toBe(413);
  });

  it("exports approved text and keeps tidy-ups out of the original columns", async () => {
    const res = await request(app).post("/api/export").send(body({
      tidy: { spaces: [], spelling: ["brand.0"] },
      reviews: [{ row: 2, status: "approved", writtenBy: "Template draft (no AI)", content }],
    }));
    expect(res.status).toBe(200);
    expect(res.body.summary).toMatchObject({ approved: 1, tidiedCells: 1 });
    expect(res.body.catalogueCsv).toContain("cp_tidied_brand");
  });

  it("builds the delivery note from the optional names and link", async () => {
    const res = await request(app).post("/api/export").send(body({ note: { customerName: "Ada\nStores", senderName: "Abimbola", packageName: "Starter", feedbackLink: "https://example.com/f" } }));
    expect(res.status).toBe(200);
    expect(res.body.deliveryNote).toContain("Hello Ada Stores,");
    expect(res.body.deliveryNote).toContain("Package: Starter.");
    expect(res.body.deliveryNote).toContain("https://example.com/f");
    expect(res.body.deliveryNote).toContain("Abimbola");
    expect((await request(app).post("/api/export").send(body())).body.deliveryNote).toContain("Hello there,");
  });

  it("rejects unreadable bodies, bad mappings and bad decisions with 400", async () => {
    const bad = [
      {},
      body({ csv: "" }),
      body({ mapping: [] }),
      body({ mapping: ["sku", "bogus", "brand", "category", "price", "storage", "condition", "warranty", "stock", "description"] }),
      body({ mapping: ["sku", "productName"] }),
      body({ mapping: [null, null, "brand", "category", "price", "storage", "condition", "warranty", "stock", "description"] }),
      body({ reviews: [{ row: 2, status: "approved" }] }),
      body({ reviews: [{ row: 99, status: "rejected" }] }),
      body({ reviews: [{ row: 2, status: "maybe" }] }),
      body({ tidy: { spaces: ["price"], spelling: [] } }),
      body({ tidy: { spaces: [], spelling: ["brand.9"] } }),
      body({ note: { customerName: "x".repeat(101) } }),
      body({ note: { feedbackLink: "x".repeat(301) } }),
    ];
    for (const payload of bad) {
      const res = await request(app).post("/api/export").send(payload);
      expect(res.status, JSON.stringify(payload).slice(0, 80)).toBe(400);
    }
  });

  it("rejects a file over the 2 MB limit and an empty-looking file", async () => {
    const huge = "A\n" + "x".repeat(2 * 1024 * 1024 + 10);
    expect((await request(app).post("/api/export").send(body({ csv: huge, mapping: ["productName"] }))).status).toBe(413);
    expect((await request(app).post("/api/export").send(body({ csv: "   \n", mapping: ["productName"] }))).status).toBe(400);
  });

  it("does not echo file contents in error responses", async () => {
    const res = await request(app).post("/api/export").send(body({ csv: "SECRET-VALUE,x\n1,2\n", mapping: ["bogus", null] }));
    expect(JSON.stringify(res.body)).not.toContain("SECRET-VALUE");
  });
});
