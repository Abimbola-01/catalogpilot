import { useRef, useState, type ChangeEvent } from "react";
import type { CsvPreviewResponse } from "../../../server/src/csv/types";
import { MAX_UPLOAD_BYTES, previewCsv } from "../api";
import MappingPanel from "./MappingPanel";
import PreviewTable from "./PreviewTable";

type State =
  | { kind: "idle" }
  | { kind: "working"; fileName: string }
  | { kind: "error"; message: string }
  | { kind: "done"; uploadId: number; fileName: string; result: CsvPreviewResponse; text: string };

const delimiterNames: Record<string, string> = { ",": "comma", ";": "semicolon", "\t": "tab", "|": "pipe" };

export default function UploadPanel() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const uploadCounter = useRef(0); // new id per upload so the mapping screen resets for each file

  async function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // lets the same file be chosen again
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setState({ kind: "error", message: "Please choose a .csv file. In Excel: Save As, then CSV UTF-8." });
      return;
    }
    if (file.size === 0) {
      setState({ kind: "error", message: "That file is empty." });
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setState({ kind: "error", message: "That file is larger than 2 MB." });
      return;
    }

    setState({ kind: "working", fileName: file.name });
    try {
      const text = await file.text();
      const result = await previewCsv(text);
      uploadCounter.current += 1;
      setState({ kind: "done", uploadId: uploadCounter.current, fileName: file.name, result, text });
    } catch (err) {
      setState({ kind: "error", message: err instanceof Error ? err.message : "Something went wrong." });
    }
  }

  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">1. Upload your product CSV</h2>
      <p className="mt-1 text-sm text-slate-600">
        CSV files only, up to 2 MB and 5,000 product rows. Your data is not changed or saved.
      </p>

      <label className="mt-3 inline-block cursor-pointer rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
        Choose CSV file
        <input type="file" accept=".csv,text/csv" onChange={onFileChange} className="sr-only" />
      </label>

      {state.kind === "working" && <p className="mt-4 text-sm text-slate-600">Reading {state.fileName}…</p>}

      {state.kind === "error" && (
        <p role="alert" className="mt-4 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {state.message}
        </p>
      )}

      {state.kind === "done" && (
        <div className="mt-6 space-y-4">
          <p className="text-sm">
            <span className="font-medium">{state.fileName}</span>: {state.result.rowCount} product rows,{" "}
            {state.result.columnCount} columns (
            {delimiterNames[state.result.delimiter] ?? "unknown"}-separated).
          </p>

          {state.result.totalIssueCount === 0 ? (
            <p className="rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">
              No structural problems found.
            </p>
          ) : (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <p className="font-medium">
                {state.result.totalIssueCount} structural {state.result.totalIssueCount === 1 ? "issue" : "issues"} to
                review
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {state.result.issues.map((issue, index) => (
                  <li key={index}>{issue.message}</li>
                ))}
              </ul>
              {state.result.totalIssueCount > state.result.issues.length && (
                <p className="mt-1">
                  …and {state.result.totalIssueCount - state.result.issues.length} more not shown.
                </p>
              )}
            </div>
          )}

          <div>
            <h3 className="mb-2 text-sm font-medium text-slate-700">
              Preview (first {state.result.previewRows.length} of {state.result.rowCount} rows, original values)
            </h3>
            <PreviewTable headers={state.result.headers} rows={state.result.previewRows} />
          </div>
        </div>
      )}
      <MappingGate state={state} />
    </section>
  );
}

function MappingGate({ state }: { state: State }) {
  if (state.kind !== "done") return null;
  return (
    <MappingPanel key={state.uploadId} headers={state.result.headers} rows={state.result.previewRows} csvText={state.text} />
  );
}
