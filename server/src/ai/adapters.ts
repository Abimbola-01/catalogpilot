import { z } from "zod";
import { AiError, type AiProvider } from "./provider.js";

interface Options { apiKey: string; model: string; baseUrl?: string; fetcher?: typeof fetch }

async function post(fetcher: typeof fetch, url: string, headers: Record<string, string>, body: unknown, signal: AbortSignal) {
  const res = await fetcher(url, {
    method: "POST", signal, headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body),
  });
  if (!res.ok) {
    // The status only. Provider error bodies can echo the input or account details.
    console.error(`AI provider answered ${res.status}`);
    if (res.status === 429) throw new AiError(429, "The AI service is busy or your account limit is reached. Try later.");
    throw new AiError(502, "The AI service refused the request. Check the API key and model on the server.");
  }
  return (await res.json()) as unknown;
}

const unexpected = () => new AiError(502, "The AI service sent an unexpected reply.");
const cutOff = () => new AiError(502, "The AI reply was cut off. Ask for fewer content types or raise AI_MAX_OUTPUT_TOKENS.");

const anthropicReply = z.object({
  content: z.array(z.object({ type: z.string(), text: z.string().optional() })),
  stop_reason: z.string().nullish(),
  usage: z.object({ input_tokens: z.number(), output_tokens: z.number() }).optional(),
});

export const anthropicProvider = ({ apiKey, model, baseUrl = "https://api.anthropic.com/v1", fetcher = fetch }: Options): AiProvider => ({
  name: "anthropic",
  model,
  async generate({ system, input, maxOutputTokens, signal }) {
    const reply = anthropicReply.safeParse(await post(fetcher, `${baseUrl}/messages`,
      { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      { model, system, max_tokens: maxOutputTokens, messages: [{ role: "user", content: input }] }, signal));
    if (!reply.success) throw unexpected();
    if (reply.data.stop_reason === "max_tokens") throw cutOff();
    const u = reply.data.usage;
    return {
      text: reply.data.content.filter((c) => c.type === "text").map((c) => c.text ?? "").join(""),
      usage: u && { inputTokens: u.input_tokens, outputTokens: u.output_tokens },
    };
  },
});

const chatReply = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string() }), finish_reason: z.string().nullish() })).min(1),
  usage: z.object({ prompt_tokens: z.number(), completion_tokens: z.number() }).optional(),
});

/** For services that copy the OpenAI "chat completions" format. */
export const openAiCompatibleProvider = ({ apiKey, model, baseUrl = "https://api.openai.com/v1", fetcher = fetch }: Options): AiProvider => ({
  name: "openai-compatible",
  model,
  async generate({ system, input, maxOutputTokens, signal }) {
    const reply = chatReply.safeParse(await post(fetcher, `${baseUrl}/chat/completions`,
      { authorization: `Bearer ${apiKey}` },
      { model, max_completion_tokens: maxOutputTokens, messages: [{ role: "system", content: system }, { role: "user", content: input }] }, signal));
    if (!reply.success) throw unexpected();
    const choice = reply.data.choices[0]!;
    if (choice.finish_reason === "length") throw cutOff();
    const u = reply.data.usage;
    return { text: choice.message.content, usage: u && { inputTokens: u.prompt_tokens, outputTokens: u.completion_tokens } };
  },
});

/** No network and no cost. Only copies supplied facts, so the screen can be tried without a key. */
export const mockProvider = (): AiProvider => ({
  name: "mock",
  async generate({ input }) {
    const { product, kinds } = JSON.parse(input) as { product: Record<string, string>; kinds: string[] };
    const title = [...new Set([product.name, product.storage].filter(Boolean))].join(" - ");
    const content = Object.fromEntries(kinds.map((k) => [k, k === "description" ? product.description ?? title : title]));
    return { text: JSON.stringify({ content, missingFacts: [] }) };
  },
});
