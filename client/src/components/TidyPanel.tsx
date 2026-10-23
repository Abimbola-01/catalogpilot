import { useEffect, useState } from "react";
import type { FieldId } from "../../../server/src/mapping/types";
import type { TidyPreviewResponse, TidySuggestResponse } from "../../../server/src/tidy/types";
import { previewTidyUps, suggestTidyUps } from "../api";

export interface TidyChoice {
  spaces: ReadonlySet<string>;
  spelling: ReadonlySet<string>;
}

interface Props {
  csvText: string;
  mapping: (FieldId | null)[];
  /** The ticked boxes live in the parent so the export can use them. */
  choice: TidyChoice;
  onChange: (next: TidyChoice) => void;
}

type SuggestLoad = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; data: TidySuggestResponse };
export type PreviewState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: TidyPreviewResponse };

const SHOWN_CHANGES = 50;
const KIND_LABELS = { spaces: "Extra spaces", spelling: "Matching spelling" } as const;

export default function TidyPanel({ csvText, mapping, choice, onChange }: Props) {
  const { spaces, spelling } = choice;
  const [load, setLoad] = useState<SuggestLoad>({ kind: "loading" });
  const [preview, setPreview] = useState<PreviewState>({ kind: "idle" });

  useEffect(() => {
    let cancelled = false;
    setLoad({ kind: "loading" });
    suggestTidyUps(csvText, mapping)
      .then((data) => {
        if (!cancelled) setLoad({ kind: "ready", data });
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoad({ kind: "error", message: err instanceof Error ? err.message : "Something went wrong." });
      });
    return () => {
      cancelled = true;
    };
  }, [csvText, mapping]);

  const selectionKey = `${[...spaces].sort().join(",")}|${[...spelling].sort().join(",")}`;
  useEffect(() => {
    if (spaces.size === 0 && spelling.size === 0) {
      setPreview({ kind: "idle" });
      return;
    }
    let cancelled = false;
    setPreview({ kind: "loading" });
    previewTidyUps(csvText, mapping, { spaces: [...spaces], spelling: [...spelling] })
      .then((data) => {
        if (!cancelled) setPreview({ kind: "ready", data });
      })
      .catch((err: unknown) => {
        if (!cancelled) setPreview({ kind: "error", message: err instanceof Error ? err.message : "Something went wrong." });
      });
    return () => {
      cancelled = true;
    };
    // selectionKey stands for the two sets, so the preview refreshes whenever a box is ticked or cleared
  }, [csvText, mapping, selectionKey]);

  const toggle = (current: ReadonlySet<string>, value: string) => {
    const next = new Set(current);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    return next;
  };

  if (load.kind === "loading") return <p className="mt-6 text-sm text-slate-600">Looking for safe tidy-ups…</p>;
  if (load.kind === "error") {
    return (
      <p role="alert" className="mt-6 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
        {load.message}
      </p>
    );
  }

  return (
    <TidyView
      suggestions={load.data}
      spaces={spaces}
      spelling={spelling}
      preview={preview}
      onToggleSpaces={(fieldId) => onChange({ spaces: toggle(spaces, fieldId), spelling })}
      onToggleSpelling={(id) => onChange({ spaces, spelling: toggle(spelling, id) })}
    />
  );
}

interface ViewProps {
  suggestions: TidySuggestResponse;
  spaces: ReadonlySet<string>;
  spelling: ReadonlySet<string>;
  preview: PreviewState;
  onToggleSpaces: (fieldId: string) => void;
  onToggleSpelling: (id: string) => void;
}

/** Pure display of the tidy-up choices and preview (no fetching), so it can be rendered and checked on its own. */
export function TidyView({ suggestions, spaces, spelling, preview, onToggleSpaces, onToggleSpelling }: ViewProps) {
  const nothingToTidy = suggestions.spaces.length === 0 && suggestions.spelling.length === 0;

  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">6. Optional tidy-ups</h2>
      <p className="mt-1 text-sm text-slate-600">
        Nothing is ticked and nothing changes unless you choose it. Your file itself is never modified: this only shows
        what would change. Only product name, brand, category, storage and description can be tidied; prices, model
        numbers, SKUs, condition, warranty and stock are never touched. Exporting a tidied file comes in a later step.
      </p>

      {nothingToTidy ? (
        <p className="mt-3 rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">
          Nothing to tidy: no extra spaces and no matching-spelling fixes found.
        </p>
      ) : (
        <>
          {suggestions.spaces.length > 0 && (
            <>
              <h3 className="mt-5 text-sm font-semibold text-slate-700">Extra spaces</h3>
              <ul className="mt-2 space-y-2 text-sm">
                {suggestions.spaces.map((item) => (
                  <li key={item.fieldId} className="rounded-lg border border-slate-300 bg-white px-3 py-2">
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={spaces.has(item.fieldId)}
                        onChange={() => onToggleSpaces(item.fieldId)}
                      />
                      <span>
                        <span className="font-medium">{item.label}</span>: remove extra spaces in {item.count}{" "}
                        {item.count === 1 ? "cell" : "cells"}
                        <span className="block text-xs text-slate-500">
                          {item.examples.map((example, index) => (
                            <span key={index} className="mr-3">
                              row {example.row}: &ldquo;<span className="whitespace-pre">{example.before}</span>&rdquo; &rarr;
                              &ldquo;<span className="whitespace-pre">{example.after}</span>&rdquo;
                            </span>
                          ))}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}

          {suggestions.spelling.length > 0 && (
            <>
              <h3 className="mt-5 text-sm font-semibold text-slate-700">Make the same value match</h3>
              <p className="mt-1 text-xs text-slate-500">
                We suggest the spelling you already use most. If you prefer another one, leave the box empty and change it
                in your own spreadsheet.
              </p>
              <ul className="mt-2 space-y-2 text-sm">
                {suggestions.spelling.map((item) => (
                  <li key={item.id} className="rounded-lg border border-slate-300 bg-white px-3 py-2">
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={spelling.has(item.id)}
                        onChange={() => onToggleSpelling(item.id)}
                      />
                      <span>
                        <span className="font-medium">{item.label}</span>: use &ldquo;{item.target}&rdquo; everywhere (changes{" "}
                        {item.changeCount} {item.changeCount === 1 ? "cell" : "cells"})
                        <span className="block text-xs text-slate-500">
                          Now used:{" "}
                          {item.variants.map((variant, index) => (
                            <span key={index}>
                              {index > 0 && " · "}&ldquo;{variant.value}&rdquo; &times;{variant.count}
                            </span>
                          ))}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}

          <h3 className="mt-6 text-sm font-semibold text-slate-700">What would change</h3>
          {preview.kind === "idle" && <p className="mt-2 text-sm text-slate-600">Tick a tidy-up above to see exactly what it would change.</p>}
          {preview.kind === "loading" && <p className="mt-2 text-sm text-slate-600">Working out the changes…</p>}
          {preview.kind === "error" && (
            <p role="alert" className="mt-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
              {preview.message}
            </p>
          )}
          {preview.kind === "ready" && (
            <>
              <p className="mt-2 text-sm">
                <span className="font-medium">{preview.data.changedCells}</span>{" "}
                {preview.data.changedCells === 1 ? "cell" : "cells"} in {preview.data.changedRows}{" "}
                {preview.data.changedRows === 1 ? "row" : "rows"} would change. Your original values are kept.
              </p>
              {preview.data.changes.length > 0 && (
                <div className="mt-2 overflow-x-auto rounded-lg border border-slate-300 bg-white">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-medium">Row</th>
                        <th className="px-3 py-2 font-medium">Column</th>
                        <th className="px-3 py-2 font-medium">Before</th>
                        <th className="px-3 py-2 font-medium">After</th>
                        <th className="px-3 py-2 font-medium">Why</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {preview.data.changes.slice(0, SHOWN_CHANGES).map((change, index) => (
                        <tr key={index}>
                          <td className="px-3 py-2 text-slate-500">{change.row}</td>
                          <td className="whitespace-nowrap px-3 py-2">{change.header.trim() || `Column`}</td>
                          <td className="max-w-[16rem] truncate whitespace-pre px-3 py-2 text-red-800" title={change.before}>
                            {change.before}
                          </td>
                          <td className="max-w-[16rem] truncate whitespace-pre px-3 py-2 text-green-800" title={change.after}>
                            {change.after}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                            {change.kinds.map((kind) => KIND_LABELS[kind]).join(" + ")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {preview.data.changedCells > Math.min(SHOWN_CHANGES, preview.data.changes.length) && (
                <p className="mt-2 text-sm text-slate-600">
                  Showing the first {Math.min(SHOWN_CHANGES, preview.data.changes.length)} of {preview.data.changedCells} changes.
                </p>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
