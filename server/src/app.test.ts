import express from "express";
import request from "supertest";
import { expect, test } from "vitest";
import { z } from "zod";
import { createApp } from "./app.js";
import { errorHandler, validateBody } from "./errors.js";

const app = createApp();

test("health check responds", async () => {
  const res = await request(app).get("/api/health");
  expect(res.status).toBe(200);
  expect(res.body.status).toBe("ok");
});

test("unknown route returns JSON 404", async () => {
  const res = await request(app).get("/nope");
  expect(res.status).toBe(404);
  expect(res.body.error.message).toBe("Not found");
});

test("invalid body returns 400", async () => {
  const t = express().use(express.json());
  t.post("/x", validateBody(z.object({ name: z.string() })), (_q, r) => { r.sendStatus(204); });
  t.use(errorHandler);
  const res = await request(t).post("/x").send({});
  expect(res.status).toBe(400);
});
