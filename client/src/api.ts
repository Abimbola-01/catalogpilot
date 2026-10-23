// Type-only imports are erased at build time, so no server code ends up in the browser bundle.
import type { CsvPreviewResponse } from "../../server/src/csv/types";
import type { ApiError } from "../../server/src/csv/types";
import type { ContentCheckResponse, ContentGenerateResponse, GeneratedContent, SourceFacts } from "../../server/src/content/types";
import type { DuplicateReportResponse } from "../../server/src/duplicates/types";
import type { ExportRequest, ExportResponse } from "../../server/src/export/types";
import type { FieldId, MappingSuggestResponse } from "../../server/src/mapping/types";
import type { TidyPreviewResponse, TidySuggestResponse } from "../../server/src/tidy/types";
import type { ReviewReportResponse } from "../../server/src/review/types";
import type { ValidationReportResponse } from "../../server/src/validation/types";

/** Mirrors the server limit for fast feedback. The server remains the authority. */
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

export const SERVER_DOWN_MESSAGE = "Could not reach the server. Is it running? (Start it with: npm run dev:server)";

async function requestJson<T>(path: string, init: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new Error(SERVER_DOWN_MESSAGE);
  }

  if (!res.ok) {
    let body: ApiError | undefined;
    try {
      body = (await res.json()) as ApiError;
    } catch {
      // Not JSON. In development the Vite proxy returns an empty HTTP 500 when the API server is down.
    }
    if (body === undefined && res.status >= 500) throw new Error(SERVER_DOWN_MESSAGE);
    throw new Error(body?.message ?? `Request failed (HTTP ${res.status}).`);
  }

  return (await res.json()) as T;
}

export function previewCsv(text: string): Promise<CsvPreviewResponse> {
  return requestJson<CsvPreviewResponse>("/api/csv/preview", {
    method: "POST",
    headers: { "Content-Type": "text/csv; charset=utf-8" },
    body: text,
  });
}

/** Sends only the column headers, never product rows. */
export function suggestMapping(headers: string[]): Promise<MappingSuggestResponse> {
  return requestJson<MappingSuggestResponse>("/api/mapping/suggest", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ headers }),
  });
}

/** Sends the CSV text and the confirmed mapping (empty entry = ignored column) to a report endpoint. */
function postCatalogue<T>(
  path: string,
  text: string,
  mapping: (FieldId | null)[],
  extra: Record<string, string> = {},
): Promise<T> {
  const params = [`mapping=${encodeURIComponent(mapping.map((field) => field ?? "").join(","))}`];
  for (const [key, value] of Object.entries(extra)) params.push(`${key}=${encodeURIComponent(value)}`);
  return requestJson<T>(`${path}?${params.join("&")}`, {
    method: "POST",
    headers: { "Content-Type": "text/csv; charset=utf-8" },
    body: text,
  });
}

export function validateCatalogue(text: string, mapping: (FieldId | null)[]): Promise<ValidationReportResponse> {
  return postCatalogue<ValidationReportResponse>("/api/validation/report", text, mapping);
}

export function reviewCatalogue(text: string, mapping: (FieldId | null)[]): Promise<ReviewReportResponse> {
  return postCatalogue<ReviewReportResponse>("/api/review/report", text, mapping);
}

export function findDuplicates(text: string, mapping: (FieldId | null)[]): Promise<DuplicateReportResponse> {
  return postCatalogue<DuplicateReportResponse>("/api/duplicates/report", text, mapping);
}

export function suggestTidyUps(text: string, mapping: (FieldId | null)[]): Promise<TidySuggestResponse> {
  return postCatalogue<TidySuggestResponse>("/api/tidy/suggest", text, mapping);
}

/** Asks what the chosen tidy-ups would change. The file itself is never modified. */
export function previewTidyUps(
  text: string,
  mapping: (FieldId | null)[],
  choices: { spaces: string[]; spelling: string[] },
): Promise<TidyPreviewResponse> {
  return postCatalogue<TidyPreviewResponse>("/api/tidy/preview", text, mapping, {
    spaces: choices.spaces.join(","),
    spelling: choices.spelling.join(","),
  });
}

/** Asks the server to write drafts for a page of products. Nothing is saved. */
export function generateContent(
  text: string,
  mapping: (FieldId | null)[],
  options: { offset: number; limit: number; whatsapp: boolean },
): Promise<ContentGenerateResponse> {
  const extra: Record<string, string> = { offset: String(options.offset), limit: String(options.limit) };
  if (options.whatsapp) extra.captions = "whatsapp";
  return postCatalogue<ContentGenerateResponse>("/api/content/generate", text, mapping, extra);
}

/** Checks text a person has edited against the product's own data. */
export function checkContent(facts: SourceFacts, content: GeneratedContent): Promise<ContentCheckResponse> {
  return requestJson<ContentCheckResponse>("/api/content/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ facts, content }),
  });
}

/** Builds the catalogue file and validation report from the person's decisions. Nothing is stored. */
export function exportCatalogue(request: ExportRequest): Promise<ExportResponse> {
  return requestJson<ExportResponse>("/api/export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
}
