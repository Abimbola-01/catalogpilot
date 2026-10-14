import { readFileSync } from "node:fs";
import { join } from "node:path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";
import { CSV_LIMITS } from "./csv/limits";

const app = createApp();
const sample = readFileSync(join(__dirname, "../../sample-data/messy-gadgets.csv"), "utf8");

describe("POST /api/csv/preview", () => {
  it("previews the sample file with the expected structure", async () => {
    const res = await request(app).post("/api/csv/preview").set("Content-Type", "text/csv").send(sample);
    expect(res.status).toBe(200);
    expect(res.body.rowCount).toBe(16);
    expect(res.body.columnCount).toBe(10);
    expect(res.body.delimiter).toBe(",");
    expect(res.body.previewRows).toHaveLength(16); // fewer rows than the preview cap
    const flagged = res.body.issues.map((i: { row: number }) => i.row);
    expect(flagged).toEqual([10, 15]);
    expect(res.body.previewRows[0].cells[4]).toBe("₦585,000");
  });

  it("rejects non-CSV content types with 415", async () => {
    const res = await request(app).post("/api/csv/preview").send({ hello: "world" });
    expect(res.status).toBe(415);
    expect(res.body.error).toBe("unsupported_media_type");
  });

  it("rejects an empty body with 400", async () => {
    const res = await request(app).post("/api/csv/preview").set("Content-Type", "text/csv").send("");
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("empty_file");
  });

  it("rejects an oversized body with 413", async () => {
    const big = "A\n" + "x".repeat(CSV_LIMITS.maxBytes + 10);
    const res = await request(app).post("/api/csv/preview").set("Content-Type", "text/csv").send(big);
    expect(res.status).toBe(413);
    expect(res.body.error).toBe("payload_too_large");
  });

  it("rejects too many rows with 422", async () => {
    const text = "A\n" + Array.from({ length: CSV_LIMITS.maxRows + 1 }, () => "x").join("\n");
    const res = await request(app).post("/api/csv/preview").set("Content-Type", "text/csv").send(text);
    expect(res.status).toBe(422);
    expect(res.body.error).toBe("too_many_rows");
    expect(res.body.limit).toBe(CSV_LIMITS.maxRows);
  });

  it("does not echo file contents in error responses", async () => {
    const res = await request(app).post("/api/csv/preview").set("Content-Type", "text/csv").send("SECRET-VALUE\n");
    expect(JSON.stringify(res.body)).not.toContain("SECRET-VALUE");
  });
});
