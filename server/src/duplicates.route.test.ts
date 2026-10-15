import { readFileSync } from "node:fs";
import { join } from "node:path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";

const app = createApp();
const sample = readFileSync(join(__dirname, "../../sample-data/messy-gadgets.csv"), "utf8");
const goodMapping = "sku,productName,brand,category,price,storage,condition,warranty,stock,description";
const post = (query: string, body = sample) =>
  request(app).post(`/api/duplicates/report${query}`).set("Content-Type", "text/csv").send(body);

describe("POST /api/duplicates/report", () => {
  it("returns grouped candidates for the sample file", async () => {
    const res = await post(`?mapping=${goodMapping}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ rowsChecked: 14, groupCount: 3, rowsInGroups: 6, incomplete: false });
  });

  it("rejects bad mappings with 400, wrong content types with 415 and empty bodies with 400", async () => {
    expect((await post("")).status).toBe(400);
    expect((await post("?mapping=sku,productName")).status).toBe(400);
    expect((await request(app).post(`/api/duplicates/report?mapping=${goodMapping}`).send({ a: 1 })).status).toBe(415);
    expect((await post(`?mapping=${goodMapping}`, "")).status).toBe(400);
  });

  it("does not echo file contents in error responses", async () => {
    const res = await post("?mapping=bogus", "SECRET-VALUE,x\n1,2\n");
    expect(JSON.stringify(res.body)).not.toContain("SECRET-VALUE");
  });
});
