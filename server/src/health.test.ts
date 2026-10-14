import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";
import { loadConfig } from "./config";

describe("GET /api/health", () => {
  it("returns status ok", async () => {
    const res = await request(createApp()).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.service).toBe("catalogpilot-api");
    expect(Number.isNaN(Date.parse(res.body.timestamp))).toBe(false);
  });

  it("does not advertise the framework", async () => {
    const res = await request(createApp()).get("/api/health");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("returns JSON 404 for unknown API routes", async () => {
    const res = await request(createApp()).get("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "not_found" });
  });
});

describe("loadConfig", () => {
  it("uses defaults when variables are missing", () => {
    expect(loadConfig({})).toEqual({ NODE_ENV: "development", PORT: 3001 });
  });

  it("rejects an invalid PORT", () => {
    expect(() => loadConfig({ PORT: "not-a-number" })).toThrow();
  });
});
