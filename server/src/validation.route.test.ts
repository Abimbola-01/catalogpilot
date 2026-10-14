import { readFileSync } from "node:fs";
import { join } from "node:path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";

const app = createApp();
const sample = readFileSync(join(__dirname, "../../sample-data/messy-gadgets.csv"), "utf8");
const goodMapping = "sku,productName,brand,category,price,storage,condition,warranty,stock,description";
const post = (query: string, body = sample) =>
  request(app).post(`/api/validation/report${query}`).set("Content-Type", "text/csv").send(body);

describe("POST /api/validation/report", () => {
  it("returns the report for the sample file", async () => {
    const res = await post(`?mapping=${goodMapping}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ totalRows: 16, rowsBlocked: 2, rowsNeedReview: 2, rowsReady: 12, totalIssueCount: 4 });
    expect(res.body.mappedFields).toHaveLength(10);
  });

  it("rejects a missing or malformed mapping with 400", async () => {
    for (const query of ["", "?mapping=sku,bogus,price", "?mapping=sku,productName"]) {
      const res = await post(query);
      expect(res.status, query).toBe(400);
      expect(res.body.error).toBe("invalid_mapping");
    }
  });

  it("rejects a mapping with a repeated field or no product name", async () => {
    expect((await post("?mapping=sku,sku,brand,category,price,storage,condition,warranty,stock,description")).status).toBe(400);
    expect((await post("?mapping=sku,,brand,category,price,storage,condition,warranty,stock,description")).status).toBe(400);
  });

  it("rejects non-CSV content with 415 and an empty body with 400", async () => {
    const wrongType = await request(app).post(`/api/validation/report?mapping=${goodMapping}`).send({ a: 1 });
    expect(wrongType.status).toBe(415);
    const empty = await post(`?mapping=${goodMapping}`, "");
    expect(empty.status).toBe(400);
  });

  it("does not echo file contents in error responses", async () => {
    const res = await post("?mapping=bogus", "SECRET-VALUE,x\n1,2\n");
    expect(JSON.stringify(res.body)).not.toContain("SECRET-VALUE");
  });
});
