// Type-only imports are erased at build time, so no server code ends up in the browser bundle.
import type { ApiError, CsvPreviewResponse } from "../../server/src/csv/types";

/** Mirrors the server limit for fast feedback. The server remains the authority. */
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

export const SERVER_DOWN_MESSAGE = "Could not reach the server. Is it running? (Start it with: npm run dev:server)";

export async function previewCsv(text: string): Promise<CsvPreviewResponse> {
  let res: Response;
  try {
    res = await fetch("/api/csv/preview", {
      method: "POST",
      headers: { "Content-Type": "text/csv; charset=utf-8" },
      body: text,
    });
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
    throw new Error(body?.message ?? `Upload failed (HTTP ${res.status}).`);
  }

  return (await res.json()) as CsvPreviewResponse;
}
