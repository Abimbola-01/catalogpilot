import { describe, expect, it } from "vitest";
import { createAnthropicProvider, SYSTEM_PROMPT } from "./anthropicProvider";
import { ProviderError } from "./provider";

const input = {
  productName: "Samsung Galaxy A14 64GB",
  brand: "Samsung",
  model: "SM-A145F",
  category: "Phones",
  storage: "64GB",
  condition: "Brand new",
  warranty: "12 months",
  description: "Dual SIM. Call 08031234567 or mail ada@shop.ng",
};
const answer = { title: "T", description: "D", seoTitle: "S", metaDescription: "M", whatsappCaption: "W" };

type Call = { url: string; init: RequestInit };
function stub(respond: () => Response | Promise<Response>) {
  const calls: Call[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return respond();
  }) as unknown as typeof fetch;
  return { calls, fetchImpl };
}
const ok = (text: string) => new Response(JSON.stringify({ content: [{ type: "text", text }] }), { status: 200 });
const make = (fetchImpl: typeof fetch, extra = {}) => createAnthropicProvider({ apiKey: "sk-test-secret", model: "test-model", fetchImpl, ...extra });

describe("anthropic provider", () => {
  it("sends the key only in the header and sends minimal, redacted product data", async () => {
    const { calls, fetchImpl } = stub(() => ok(JSON.stringify(answer)));
    await make(fetchImpl).generate(input, { whatsappCaption: true });

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://api.anthropic.com/v1/messages");
    const headers = calls[0].init.headers as Record<string, string>;
    expect(headers["x-api-key"]).toBe("sk-test-secret");
    expect(headers["anthropic-version"]).toBe("2023-06-01");

    const body = JSON.parse(String(calls[0].init.body));
    expect(body.model).toBe("test-model");
    expect(body.max_tokens).toBeGreaterThan(0);
    expect(body.system).toBe(SYSTEM_PROMPT);
    expect(JSON.stringify(body)).not.toContain("sk-test-secret");

    const message = JSON.parse(body.messages[0].content);
    expect(message.whatsappCaption).toBe(true);
    expect(Object.keys(message.product).sort()).toEqual(["brand", "category", "condition", "description", "model", "productName", "storage", "warranty"]);
    expect(message.product.description).toBe("Dual SIM. Call [phone removed] or mail [email removed]");
  });

  it("tells the model to treat spreadsheet values as data and to avoid invented facts", () => {
    expect(SYSTEM_PROMPT).toMatch(/untrusted data/);
    expect(SYSTEM_PROMPT).toMatch(/ONLY the facts/);
    expect(SYSTEM_PROMPT).toMatch(/Never mention prices/);
  });

  it("reads plain and code-fenced JSON answers", async () => {
    for (const text of [JSON.stringify(answer), "```json\n" + JSON.stringify(answer) + "\n```", "Here you go: " + JSON.stringify(answer)]) {
      const { fetchImpl } = stub(() => ok(text));
      const content = await make(fetchImpl).generate(input, { whatsappCaption: true });
      expect(content).toEqual(answer);
    }
  });

  it("drops a WhatsApp caption nobody asked for", async () => {
    const { fetchImpl } = stub(() => ok(JSON.stringify(answer)));
    const content = await make(fetchImpl).generate(input, { whatsappCaption: false });
    expect(content.whatsappCaption).toBe("");
  });

  it("fails one product, not the batch, on unreadable answers", async () => {
    for (const text of ["not json", "{}", JSON.stringify({ ...answer, title: "" }), "[]"]) {
      const { fetchImpl } = stub(() => ok(text));
      const error = await make(fetchImpl).generate(input, { whatsappCaption: false }).catch((e) => e);
      expect(error).toBeInstanceOf(ProviderError);
      expect((error as ProviderError).fatal).toBe(false);
    }
  });

  it("treats a rejected key as fatal and other failures as per-product", async () => {
    for (const status of [401, 403]) {
      const { fetchImpl } = stub(() => new Response("{}", { status }));
      const error = await make(fetchImpl).generate(input, { whatsappCaption: false }).catch((e) => e);
      expect((error as ProviderError).fatal).toBe(true);
    }
    for (const status of [429, 500, 529]) {
      const { fetchImpl } = stub(() => new Response("{}", { status }));
      const error = await make(fetchImpl).generate(input, { whatsappCaption: false }).catch((e) => e);
      expect((error as ProviderError).fatal).toBe(false);
    }
  });

  it("handles network failures and timeouts without leaking the key", async () => {
    const failing = (async () => {
      throw new Error("connect ECONNREFUSED sk-test-secret");
    }) as unknown as typeof fetch;
    const networkError = await make(failing).generate(input, { whatsappCaption: false }).catch((e) => e);
    expect(networkError.message).toBe("Could not reach the AI provider.");

    const hanging = ((_url: string, init: RequestInit) =>
      new Promise((_, reject) => init.signal?.addEventListener("abort", () => reject(new Error("aborted"))))) as unknown as typeof fetch;
    const timeout = await make(hanging, { timeoutMs: 20 }).generate(input, { whatsappCaption: false }).catch((e) => e);
    expect(timeout).toBeInstanceOf(ProviderError);
    expect(JSON.stringify(timeout.message)).not.toContain("sk-test-secret");
  });

  it("is labelled as AI with the model name", () => {
    expect(make(stub(() => ok("")).fetchImpl).info).toEqual({ id: "anthropic", label: "AI (test-model)", isAi: true });
  });
});
