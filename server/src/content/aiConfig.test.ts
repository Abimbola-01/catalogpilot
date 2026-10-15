import { describe, expect, it } from "vitest";
import { createProvider, loadAiConfig } from "./aiConfig";
import { DailyLimit } from "./dailyLimit";

describe("loadAiConfig", () => {
  it("defaults to the template writer with safe limits", () => {
    expect(loadAiConfig({})).toMatchObject({ AI_PROVIDER: "template", AI_MODEL: "claude-haiku-5-5", AI_MAX_ROWS_PER_REQUEST: 10, AI_DAILY_ROW_LIMIT: 200 });
    expect(createProvider(loadAiConfig({})).info.isAi).toBe(false);
  });

  it("requires a key for the Anthropic provider, treating an empty value as missing", () => {
    expect(() => loadAiConfig({ AI_PROVIDER: "anthropic" })).toThrow(/ANTHROPIC_API_KEY/);
    expect(() => loadAiConfig({ AI_PROVIDER: "anthropic", ANTHROPIC_API_KEY: "" })).toThrow(/ANTHROPIC_API_KEY/);
  });

  it("builds the Anthropic provider when configured", () => {
    const provider = createProvider(loadAiConfig({ AI_PROVIDER: "anthropic", ANTHROPIC_API_KEY: "sk-x", AI_MODEL: "my-model" }));
    expect(provider.info).toEqual({ id: "anthropic", label: "AI (my-model)", isAi: true });
  });

  it("treats empty .env values as unset and rejects bad values", () => {
    expect(loadAiConfig({ AI_MODEL: "", ANTHROPIC_API_KEY: "" }).AI_MODEL).toBe("claude-haiku-5-5");
    expect(() => loadAiConfig({ AI_PROVIDER: "other" })).toThrow();
    expect(() => loadAiConfig({ AI_MAX_ROWS_PER_REQUEST: "0" })).toThrow();
    expect(() => loadAiConfig({ AI_DAILY_ROW_LIMIT: "abc" })).toThrow();
  });

  it("never includes the key in a validation error", () => {
    try {
      loadAiConfig({ AI_PROVIDER: "other", ANTHROPIC_API_KEY: "sk-secret-value" });
    } catch (err) {
      expect(String(err)).not.toContain("sk-secret-value");
    }
  });
});

describe("DailyLimit", () => {
  it("allows requests up to the limit and refuses the one that would exceed it, without using any", () => {
    const limit = new DailyLimit(5);
    expect(limit.tryConsume(3)).toBe(true);
    expect(limit.tryConsume(3)).toBe(false);
    expect(limit.remaining()).toBe(2);
    expect(limit.tryConsume(2)).toBe(true);
    expect(limit.remaining()).toBe(0);
  });

  it("starts again on the next UTC day", () => {
    let now = new Date("2026-10-15T23:59:00Z");
    const limit = new DailyLimit(2, () => now);
    expect(limit.tryConsume(2)).toBe(true);
    expect(limit.tryConsume(1)).toBe(false);
    now = new Date("2026-10-16T00:01:00Z");
    expect(limit.tryConsume(2)).toBe(true);
  });
});
