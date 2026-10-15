import { readFileSync } from "node:fs";
import { join } from "node:path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";

const app = createApp();
const sample = readFileSync(join(__dirname, "../../sample-data/messy-gadgets.csv"), "utf8");
const goodMapping = "sku,productName,brand,category,price,storage,condition,warranty,stock,description";
const post = (path: string, query: string, body = sample) =>
  request(app).post(`/api/tidy/${path}${query}`).set("Content-Type", "text/csv").send(body);

describe("POST /api/tidy/suggest", () => {
  it("returns spelling suggestions for the sample file", async () => {
    const res = await post("suggest", `?mapping=${goodMapping}`);
    expect(res.status).toBe(200);
    expect(res.body.spelling.map((s: { id: string }) => s.id)).toEqual(["brand.0", "brand.1", "category.0", "storage.0"]);
    expect(res.body.spaces).toEqual([]);
  });
});

describe("POST /api/tidy/preview", () => {
  it("previews the chosen tidy-ups", async () => {
    const res = await post("preview", `?mapping=${goodMapping}&spelling=brand.0,brand.1,category.0,storage.0`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ changedCells: 4, changedRows: 2 });
  });

  it("changes nothing when nothing is chosen", async () => {
    expect((await post("preview", `?mapping=${goodMapping}`)).body.changedCells).toBe(0);
    expect((await post("preview", `?mapping=${goodMapping}&spaces=&spelling=`)).body.changedCells).toBe(0);
  });

  it("rejects fields that must never change and unknown fixes with 400", async () => {
    for (const query of ["&spaces=price", "&spaces=condition", "&spaces=model", "&spelling=brand.9", "&spelling=nonsense"]) {
      const res = await post("preview", `?mapping=${goodMapping}${query}`);
      expect(res.status, query).toBe(400);
      expect(res.body.error).toBe("invalid_choice");
    }
  });

  it("rejects bad mappings with 400, wrong content types with 415 and empty bodies with 400", async () => {
    expect((await post("preview", "")).status).toBe(400);
    expect((await request(app).post(`/api/tidy/preview?mapping=${goodMapping}`).send({ a: 1 })).status).toBe(415);
    expect((await post("preview", `?mapping=${goodMapping}`, "")).status).toBe(400);
  });

  it("does not echo file contents in error responses", async () => {
    const res = await post("preview", "?mapping=bogus", "SECRET-VALUE,x\n1,2\n");
    expect(JSON.stringify(res.body)).not.toContain("SECRET-VALUE");
  });
});
