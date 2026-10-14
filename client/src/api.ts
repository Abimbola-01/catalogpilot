// Type-only imports are erased at build time, so no server code ends up in the browser bundle.
import type { ApiError, CsvPreviewResponse } from "../../server/src/csv/types";

/** Mirrors the server limit for fast feedback. The server remains the authority. */
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

export async function previewCsv(text: string): Promise<CsvPreviewResponse> {
  let res: Response;
  try {
    res = await fetch("/api/csv/preview", {
      method: "POST",
      headers: { "Content-Type": "text/csv; charset=utf-8" },
      body: text,
    });
  } catch {
    throw new Error("Could not reach the server. Is it running?");
  }

  if (!res.ok) {
    let message = `Upload failed (HTTP ${res.status}).`;
    try {
      const body = (await res.json()) as ApiError;
      if (body.message) message = body.message;
    } catch {
      // keep the generic message
    }
    throw new Error(message);
  }

  return (await res.json()) as CsvPreviewResponse;
}
