import { useEffect, useMemo, useState } from "react";
import type { CsvPreviewRow } from "../../../server/src/csv/types";
import type { FieldId, MappingSuggestResponse } from "../../../server/src/mapping/types";
import { suggestMapping } from "../api";
import ContentPanel, { type Draft } from "./ContentPanel";
import DuplicatePanel from "./DuplicatePanel";
import ExportPanel from "./ExportPanel";
import PreviewTable from "./PreviewTable";
import ReviewPanel from "./ReviewPanel";
import TidyPanel, { type TidyChoice } from "./TidyPanel";
import ValidationPanel from "./ValidationPanel";

interface Props {
  headers: string[];
  rows: CsvPreviewRow[];
  /** The uploaded file text, kept in the browser so it can be checked once the mapping is confirmed. */
  csvText: string;
}

type Load =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: MappingSuggestResponse };

/** The first few non-empty example values in a column, exactly as uploaded. */
function samplesFor(rows: CsvPreviewRow[], columnIndex: number): string[] {
  return rows
    .map((row) => row.cells[columnIndex] ?? "")
    .filter((cell) => cell.trim() !== "")
    .slice(0, 3);
}

export default function MappingPanel({ headers, rows, csvText }: Props) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [assignment, setAssignment] = useState<(FieldId | null)[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [checking, setChecking] = useState(false);
  // Decisions made in the later steps live here so the export can use them. They reset whenever the mapping changes.
  const [tidy, setTidy] = useState<TidyChoice>({ spaces: new Set(), spelling: new Set() });
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const resetDecisions = () => {
    setTidy({ spaces: new Set(), spelling: new Set() });
    setDrafts([]);
  };

  useEffect(() => {
    let cancelled = false;
    setLoad({ kind: "loading" });
    suggestMapping(headers)
      .then((data) => {
        if (cancelled) return;
        setAssignment(data.suggestions.map((s) => s.fieldId));
        setLoad({ kind: "ready", data });
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoad({ kind: "error", message: err instanceof Error ? err.message : "Something went wrong." });
      });
    return () => {
      cancelled = true;
    };
  }, [headers]);

  const missingRequired = useMemo(() => {
    if (load.kind !== "ready") return [];
    return load.data.fields.filter((field) => field.required && !assignment.includes(field.id));
  }, [load, assignment]);

  if (load.kind === "loading") return <p className="mt-8 text-sm text-slate-600">Suggesting column matches…</p>;
  if (load.kind === "error") {
    return (
      <p role="alert" className="mt-8 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
        {load.message}
      </p>
    );
  }

  const { fields, suggestions } = load.data;

  /** Choosing a field for one column removes it from any other column, so a field is never used twice. */
  function choose(columnIndex: number, value: string) {
    const fieldId = value === "" ? null : (value as FieldId);
    setConfirmed(false);
    setChecking(false);
    resetDecisions();
    setAssignment((current) =>
      current.map((existing, index) => {
        if (index === columnIndex) return fieldId;
        return fieldId !== null && existing === fieldId ? null : existing;
      }),
    );
  }

  if (confirmed) {
    const mapped = fields
      .map((field) => ({ field, columnIndex: assignment.indexOf(field.id) }))
      .filter((entry) => entry.columnIndex !== -1);
    const mappedRows: CsvPreviewRow[] = rows.map((row) => ({
      rowNumber: row.rowNumber,
      cells: mapped.map((entry) => row.cells[entry.columnIndex] ?? ""),
    }));
    const ignored = headers.filter((_, index) => assignment[index] === null);

    return (
      <section className="mt-8">
        <h2 className="text-lg font-semibold">2. Column mapping confirmed</h2>
        <p className="mt-1 text-sm text-slate-600">
          {mapped.length} of {headers.length} columns mapped
          {ignored.length > 0 && <>; ignored: {ignored.map((h) => h.trim() || "(blank)").join(", ")}</>}. Values below are
          exactly as uploaded.
        </p>
        <div className="mt-3">
          <PreviewTable headers={mapped.map((entry) => entry.field.label)} rows={mappedRows} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setChecking(true)}
            disabled={checking}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            Check my data
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmed(false);
              setChecking(false);
              resetDecisions();
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm hover:bg-slate-100"
          >
            Edit mapping
          </button>
        </div>
        {checking && (
          <>
            <ValidationPanel csvText={csvText} mapping={assignment} />
            <ReviewPanel csvText={csvText} mapping={assignment} />
            <DuplicatePanel csvText={csvText} mapping={assignment} />
            <TidyPanel csvText={csvText} mapping={assignment} choice={tidy} onChange={setTidy} />
            <ContentPanel csvText={csvText} mapping={assignment} drafts={drafts} setDrafts={setDrafts} />
            <ExportPanel csvText={csvText} mapping={assignment} tidy={tidy} drafts={drafts} />
          </>
        )}
      </section>
    );
  }

  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">2. Match your columns</h2>
      <p className="mt-1 text-sm text-slate-600">
        Tell CatalogPilot what each column contains. We suggest matches; please check them, especially anything
        marked &ldquo;Check this&rdquo;. Your data is never changed.
      </p>

      <div className="mt-3 overflow-x-auto rounded-lg border border-slate-300 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-3 py-2 font-medium">Your column</th>
              <th className="px-3 py-2 font-medium">Examples</th>
              <th className="px-3 py-2 font-medium">This column is</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {headers.map((header, columnIndex) => {
              const suggestion = suggestions[columnIndex];
              const current = assignment[columnIndex] ?? null;
              const badge =
                current === null
                  ? null
                  : current === suggestion.fieldId
                    ? suggestion.confidence === "high"
                      ? { text: "Suggested", style: "bg-green-100 text-green-800" }
                      : { text: "Check this", style: "bg-amber-100 text-amber-900" }
                    : { text: "Set by you", style: "bg-slate-100 text-slate-700" };
              const examples = samplesFor(rows, columnIndex);

              return (
                <tr key={columnIndex}>
                  <td className="whitespace-nowrap px-3 py-2 font-medium">
                    {header.trim() !== "" ? header : <span className="text-slate-400">(column {columnIndex + 1}, no name)</span>}
                  </td>
                  <td className="max-w-[18rem] truncate px-3 py-2 text-slate-600" title={examples.join(" | ")}>
                    {examples.length > 0 ? examples.join(" | ") : <span className="text-slate-400">(empty in preview)</span>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <select
                      aria-label={`What does the column "${header}" contain?`}
                      value={current ?? ""}
                      onChange={(event) => choose(columnIndex, event.target.value)}
                      className="rounded-md border border-slate-300 bg-white px-2 py-1"
                    >
                      <option value="">Ignore this column</option>
                      {fields.map((field) => (
                        <option key={field.id} value={field.id}>
                          {field.label}
                          {field.required ? " (required)" : ""}
                        </option>
                      ))}
                    </select>
                    {badge && <span className={`ml-2 rounded px-1.5 py-0.5 text-xs ${badge.style}`}>{badge.text}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {missingRequired.length > 0 && (
        <p role="alert" className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Still needed: {missingRequired.map((field) => field.label).join(", ")}. Choose which column holds it.
        </p>
      )}

      <button
        type="button"
        disabled={missingRequired.length > 0}
        onClick={() => setConfirmed(true)}
        className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        Confirm mapping
      </button>
    </section>
  );
}
