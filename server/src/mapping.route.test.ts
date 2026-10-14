import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";
import { CSV_LIMITS } from "./csv/limits";

const app = createApp();

describe("POST /api/mapping/suggest", () => {
  it("returns field definitions and one suggestion per header", async () => {
    const res = await request(app).post("/api/mapping/suggest").send({ headers: ["SKU", "Product Name", "Price (NGN)", "Mystery"] });
    expect(res.status).toBe(200);
    expect(res.body.fields).toHaveLength(11);
    expect(res.body.suggestions.map((s: { fieldId: string | null }) => s.fieldId)).toEqual([
      "sku",
      "productName",
      "price",
      null,
    ]);
    expect(res.body.suggestions[3].confidence).toBe("none");
  });

  it("rejects a missing or malformed body with 400", async () => {
    for (const body of [{}, { headers: "SKU" }, { headers: [] }, { headers: [1, 2] }]) {
      const res = await request(app).post("/api/mapping/suggest").send(body);
      expect(res.status).toBe(400);
      expect(res.body.error).toBe("invalid_request");
    }
  });

  it("rejects too many headers and over-long headers", async () => {
    const many = Array.from({ length: CSV_LIMITS.maxColumns + 1 }, (_, i) => `c${i}`);
    expect((await request(app).post("/api/mapping/suggest").send({ headers: many })).status).toBe(400);
    expect((await request(app).post("/api/mapping/suggest").send({ headers: ["x".repeat(201)] })).status).toBe(400);
  });

  it("does not echo submitted values in error responses", async () => {
    const res = await request(app).post("/api/mapping/suggest").send({ headers: [123], secret: "SECRET-VALUE" });
    expect(JSON.stringify(res.body)).not.toContain("SECRET-VALUE");
  });
});
