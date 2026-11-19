import { useEffect, useState } from "react";
import type { ExportRequest, ExportResponse } from "../../../server/src/export/types";
import type { FieldId } from "../../../server/src/mapping/types";
import { exportCatalogue } from "../api";
import type { Draft } from "./ContentPanel";
import type { TidyChoice } from "./TidyPanel";

interface Props {
  csvText: string;
  mapping: (FieldId | null)[];
  tidy: TidyChoice;
  drafts: Draft[];
}

export type ExportState =
  | { kind: "idle" }
  | { kind: "working" }
  | { kind: "error"; message: string }
  | { kind: "ready"; result: ExportResponse };

/** Saves text as a file in the browser. Nothing is sent anywhere. */
function download(fileName: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function countDrafts(drafts: Draft[]) {
  const written = drafts.filter((draft) => draft.item.content);
  return {
    approved: written.filter((draft) => draft.status === "approved").length,
    rejected: written.filter((draft) => draft.status === "rejected").length,
    pending: written.filter((draft) => draft.status === "pending").length,
  };
}

export interface NoteInputs {
  customerName: string;
  senderName: string;
  packageName: string;
  feedbackLink: string;
}

export default function ExportPanel({ csvText, mapping, tidy, drafts }: Props) {
  const [state, setState] = useState<ExportState>({ kind: "idle" });
  const [note, setNote] = useState<NoteInputs>({ customerName: "", senderName: "", packageName: "", feedbackLink: "" });
  const [copied, setCopied] = useState(false);

  // A prepared export describes the decisions at that moment, so any later change makes it out of date.
  const stamp = JSON.stringify([
    [...tidy.spaces].sort(),
    [...tidy.spelling].sort(),
    drafts.map((draft) => [draft.item.row, draft.status, draft.status === "approved" ? (draft.edited ?? draft.item.content) : null]),
  ]);
  useEffect(() => {
    setState({ kind: "idle" });
  }, [stamp]);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false); // the message is in a text box, so it can still be selected and copied by hand
    }
  }

  async function prepare() {
    setState({ kind: "working" });
    setCopied(false);
    const request: ExportRequest = {
      csv: csvText,
      mapping: mapping.map((field) => field ?? null),
      tidy: { spaces: [...tidy.spaces], spelling: [...tidy.spelling] },
      note,
      reviews: drafts
        .filter((draft) => draft.item.content)
        .map((draft) => ({
          row: draft.item.row,
          status: draft.status,
          writtenBy: draft.status === "approved" ? draft.writtenBy : undefined,
          content: draft.status === "approved" ? (draft.edited ?? draft.item.content ?? undefined) : undefined,
        })),
    };
    try {
      setState({ kind: "ready", result: await exportCatalogue(request) });
    } catch (err) {
      setState({ kind: "error", message: err instanceof Error ? err.message : "Something went wrong." });
    }
  }

  return (
    <ExportView
      counts={countDrafts(drafts)}
      tidyChoices={tidy.spaces.size + tidy.spelling.size}
      state={state}
      onPrepare={prepare}
      onDownload={download}
      note={note}
      onNoteChange={(field, value) => setNote((current) => ({ ...current, [field]: value }))}
      onCopy={copy}
      copied={copied}
    />
  );
}

interface ViewProps {
  counts: { approved: number; rejected: number; pending: number };
  tidyChoices: number;
  state: ExportState;
  onPrepare: () => void;
  onDownload: (fileName: string, text: string) => void;
  note: NoteInputs;
  onNoteChange: (field: keyof NoteInputs, value: string) => void;
  onCopy: (text: string) => void;
  copied: boolean;
}

/** Pure display of the export step (no fetching or saving), so it can be rendered and checked on its own. */
export function ExportView({ counts, tidyChoices, state, onPrepare, onDownload, note, onNoteChange, onCopy, copied }: ViewProps) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">8. Review and export</h2>
      <p className="mt-1 text-sm text-slate-600">
        You get two files: your <strong>catalogue</strong> and a row-by-row <strong>validation report</strong>. Your original
        columns are exported exactly as you uploaded them. Everything CatalogPilot adds is in separate columns that start with
        &ldquo;cp_&rdquo;, and generated text is included only for products you approved.
      </p>

      <ul className="mt-3 space-y-1 text-sm">
        <li>
          Approved drafts: <span className="font-medium">{counts.approved}</span> (included)
        </li>
        <li>
          Rejected drafts: <span className="font-medium">{counts.rejected}</span> (not included)
        </li>
        <li>
          Drafts not reviewed yet: <span className="font-medium">{counts.pending}</span> (not included)
        </li>
        <li>
          Tidy-ups you ticked: <span className="font-medium">{tidyChoices}</span> (added as separate cp_tidied_ columns)
        </li>
      </ul>
      {counts.approved === 0 && (
        <p className="mt-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Nothing is approved yet, so the catalogue will contain your original data and the status columns, but no generated text.
        </p>
      )}

      <fieldset className="mt-4 rounded-lg border border-slate-300 bg-white px-3 py-3">
        <legend className="px-1 text-sm font-medium">Message to your customer (optional)</legend>
        <p className="text-xs text-slate-500">
          These only fill in the delivery message. Change them, then press &ldquo;Prepare the export&rdquo; again to update it.
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {(
            [
              ["customerName", "Customer or store name"],
              ["senderName", "Your name"],
              ["packageName", "Package (for example Nigeria Catalogue Cleanup, up to 100 products)"],
              ["feedbackLink", "Feedback form link (optional)"],
            ] as const
          ).map(([field, label]) => (
            <label key={field} className="block text-xs">
              {label}
              <input
                type="text"
                value={note[field]}
                maxLength={field === "feedbackLink" ? 300 : 100}
                onChange={(event) => onNoteChange(field, event.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-sm"
              />
            </label>
          ))}
        </div>
      </fieldset>

      <button
        type="button"
        onClick={onPrepare}
        disabled={state.kind === "working"}
        className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {state.kind === "working" ? "Preparing…" : "Prepare the export"}
      </button>

      {state.kind === "error" && (
        <p role="alert" className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {state.message}
        </p>
      )}

      {state.kind === "ready" && (
        <div className="mt-4 rounded-lg border border-green-300 bg-green-50 px-4 py-3 text-sm">
          <p className="font-medium text-green-900">Your files are ready.</p>
          <ul className="mt-2 space-y-1 text-green-900">
            <li>
              Catalogue: {state.result.summary.exportedRows} of {state.result.summary.totalRows} rows exported
              {state.result.summary.excludedRows > 0 && (
                <>
                  ; <span className="font-medium">{state.result.summary.excludedRows} left out</span> because their cells may be
                  shifted (they are listed in the report)
                </>
              )}
              .
            </li>
            <li>
              Content: {state.result.summary.approved} approved
              {state.result.summary.approvedWithWarnings > 0 && <> ({state.result.summary.approvedWithWarnings} with remaining warnings, noted in the file)</>}
              , {state.result.summary.rejected} rejected, {state.result.summary.pending} not reviewed, {state.result.summary.noDraft} without a draft
              {state.result.summary.blockedRows > 0 && <>, {state.result.summary.blockedRows} without a product name</>}.
            </li>
            <li>Tidy-ups applied in separate columns: {state.result.summary.tidiedCells} cells.</li>
            <li>
              Report: {state.result.summary.reportErrors} errors, {state.result.summary.reportWarnings} warnings,{" "}
              {state.result.summary.reportNotes} notes.
            </li>
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onDownload(state.result.catalogueFileName, state.result.catalogueCsv)}
              className="rounded-lg bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800"
            >
              Download the catalogue (CSV)
            </button>
            <button
              type="button"
              onClick={() => onDownload(state.result.reportFileName, state.result.reportCsv)}
              className="rounded-lg border border-green-700 bg-white px-4 py-2 font-medium text-green-800 hover:bg-green-100"
            >
              Download the validation report (CSV)
            </button>
          </div>
          <h3 className="mt-4 text-sm font-medium text-green-900">Message for your customer</h3>
          <textarea
            readOnly
            value={state.result.deliveryNote}
            rows={16}
            className="mt-1 w-full rounded-md border border-green-300 bg-white px-2 py-1 text-sm"
          />
          <button
            type="button"
            onClick={() => onCopy(state.result.deliveryNote)}
            className="mt-2 rounded-lg border border-green-700 bg-white px-3 py-1.5 text-sm font-medium text-green-800 hover:bg-green-100"
          >
            {copied ? "Copied" : "Copy the message"}
          </button>
          <p className="mt-3 text-xs text-green-900">
            Both files open in Excel with symbols such as the naira sign shown correctly. Generated columns are protected against
            spreadsheet formulas; your own cells are exported exactly as you wrote them, and any that start with = + - or @ are
            listed in the report. If you change any decision above, prepare the export again.
          </p>
        </div>
      )}
    </section>
  );
}
