import request from "supertest";
import { describe, expect, test, vi } from "vitest";
import { createApp } from "../app.js";
import { configSchema } from "../config.js";
import { anthropicProvider, mockProvider, openAiCompatibleProvider } from "./adapters.js";
import { generateContent } from "./generate.js";
import { findProblems } from "./guard.js";
import { createLimiter } from "./limits.js";
import type { AiProvider } from "./provider.js";

const facts = { name: "Sample Phone X 128GB", brand: "ExampleCo" };
const req = { product: facts, kinds: ["title" as const] };
const options = { timeoutMs: 50, maxOutputTokens: 500 };
const replying = (text: string): AiProvider => ({ name: "fake", generate: async () => ({ text }) });
const good = (title: string) => JSON.stringify({ content: { title }, missingFacts: [] });

describe("factual guard", () => {
  test.each([
    "Sample Phone X 256GB", "Sample Phone X 128MB", "Sample Phone X with 1 year warranty",
    "Brand new Sample Phone X", "Sample Phone X, free delivery", "Sample Phone X now in stock",
    "Sample Phone X for ₦150,000", "The best Sample Phone X", "Waterproof Sample Phone X", "Black Sample Phone X",
  ])("flags an invention: %s", (text) => expect(findProblems(text, facts).length).toBeGreaterThan(0));

  test("accepts text built from the facts", () => {
    expect(findProblems("ExampleCo Sample Phone X 128 GB", facts)).toEqual([]);
    expect(findProblems("Brand new, ₦150000, 6 months warranty", { condition: "Brand New", price: "₦150,000", warranty: "6 months" })).toEqual([]);
  });
  test("flags a warranty when the data says none", () => {
    expect(findProblems("Comes with warranty", { warranty: "None" })).not.toEqual([]);
  });
});

describe("replies", () => {
  test.each([
    "not json", "{}", good(""), good("x".repeat(201)),
    JSON.stringify({ content: { title: "A", price: "1" }, missingFacts: [] }),
    JSON.stringify({ content: {}, missingFacts: [] }),
  ])("rejects a malformed reply", async (text) => {
    await expect(generateContent(replying(text), req, options)).rejects.toMatchObject({ status: 502 });
  });
  test("keeps facts, suggestions, problems and warnings apart", async () => {
    const result = await generateContent(replying(good("Sample Phone X 256GB")), req, options);
    expect(result.status).toBe("needs_review");
    expect(result.original).toEqual(facts);
    expect(result.suggestions[0]!.problems).not.toEqual([]);
    expect(result.warnings[0]).toContain("warranty");
  });
  test("handles a provider failure and a timeout", async () => {
    const failing: AiProvider = { name: "f", generate: async () => { throw new Error("secret detail"); } };
    await expect(generateContent(failing, req, options)).rejects.toMatchObject({ status: 502, message: "The AI service could not be reached." });
    const hanging: AiProvider = { name: "h", generate: () => new Promise(() => {}) };
    await expect(generateContent(hanging, req, options)).rejects.toMatchObject({ status: 504 });
  });
});

describe("adapters", () => {
  const call = { system: "s", input: "i", maxOutputTokens: 9, signal: new AbortController().signal };
  const answering = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
  test("read each provider format", async () => {
    const a = anthropicProvider({ apiKey: "k", model: "m", fetcher: answering({ content: [{ type: "thinking" }, { type: "text", text: "hi" }] }) });
    const o = openAiCompatibleProvider({ apiKey: "k", model: "m", fetcher: answering({ choices: [{ message: { content: "yo" } }] }) });
    expect((await a.generate(call)).text).toBe("hi");
    expect((await o.generate(call)).text).toBe("yo");
  });
  test("turn errors and cut-off replies into safe errors", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const bad = anthropicProvider({ apiKey: "k", model: "m", fetcher: answering({ error: "k" }, 401) });
    await expect(bad.generate(call)).rejects.toMatchObject({ status: 502 });
    const cut = anthropicProvider({ apiKey: "k", model: "m", fetcher: answering({ content: [], stop_reason: "max_tokens" }) });
    await expect(cut.generate(call)).rejects.toThrow("cut off");
    vi.restoreAllMocks();
  });
});

describe("route", () => {
  const settings = configSchema.parse({ AI_REQUESTS_PER_MINUTE: "1" });
  const post = (app: ReturnType<typeof createApp>, body: object) => request(app).post("/api/ai/generate").send(body);
  test("generates, refuses extra fields, then limits", async () => {
    const app = createApp(settings, mockProvider());
    expect((await post(app, { product: { ...facts, sku: "1" }, kinds: ["title"] })).status).toBe(400);
    expect((await post(app, req)).body.status).toBe("ok");
    expect((await post(app, req)).status).toBe(429);
  });
  test("says when AI is not set up", async () => {
    expect((await post(createApp(settings, undefined), req)).status).toBe(503);
  });
  test("daily limit resets after a day", () => {
    let now = 0;
    const limit = createLimiter(10, 1, () => now);
    limit();
    expect(limit).toThrow("daily");
    now = 86_400_000;
    expect(limit).not.toThrow();
  });
  test("a real provider needs a key and model", () => {
    expect(configSchema.safeParse({ AI_PROVIDER: "anthropic" }).success).toBe(false);
  });
});
