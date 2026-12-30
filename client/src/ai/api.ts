import type { AiStatus, GenerateRequest, GenerateResponse } from "@catalogpilot/shared";
import { z } from "zod";

const responseSchema = z.object({
  status: z.enum(["ok", "needs_review"]),
  original: z.record(z.string(), z.string()),
  suggestions: z.array(z.object({
    kind: z.enum(["title", "description", "seoTitle", "metaDescription", "whatsapp", "social"]),
    text: z.string(), problems: z.array(z.string()), notes: z.array(z.string()),
  })),
  warnings: z.array(z.string()),
  provider: z.string(),
});

export class RequestError extends Error {
  constructor(message: string, public status = 0) { super(message); }
}

export async function fetchStatus(): Promise<AiStatus> {
  const res = await fetch("/api/ai/status");
  return z.object({ configured: z.boolean(), provider: z.string(), model: z.string().optional() }).parse(await res.json());
}

export async function generate(request: GenerateRequest): Promise<GenerateResponse> {
  let res: Response;
  let body: unknown;
  try {
    res = await fetch("/api/ai/generate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(request) });
    body = await res.json();
  } catch {
    throw new RequestError("The server could not be reached. Is it running?");
  }
  if (!res.ok) {
    const message = z.object({ error: z.object({ message: z.string() }) }).safeParse(body);
    throw new RequestError(message.success ? message.data.error.message : "Generation failed.", res.status);
  }
  const parsed = responseSchema.safeParse(body);
  if (!parsed.success) throw new RequestError("The server sent an unexpected reply.");
  return parsed.data;
}
