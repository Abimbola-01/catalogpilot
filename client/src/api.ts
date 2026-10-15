// Type-only imports are erased at build time, so no server code ends up in the browser bundle.
import type { CsvPreviewResponse } from "../../server/src/csv/types";
import type { ApiError } from "../../server/src/csv/types";
import type { DuplicateReportResponse } from "../../server/src/duplicates/types";
import type { FieldId, MappingSuggestResponse } from "../../server/src/mapping/types";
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
function postCatalogue<T>(path: string, text: string, mapping: (FieldId | null)[]): Promise<T> {
  const query = encodeURIComponent(mapping.map((field) => field ?? "").join(","));
  return requestJson<T>(`${path}?mapping=${query}`, {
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
