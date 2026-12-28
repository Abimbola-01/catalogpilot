import { useState } from "react";
import type { Approvals, Change } from "../quality/cleanup";

const PAGE_SIZE = 25;

/** Quotes and dots make leading, trailing and repeated spaces visible. */
const show = (value: string) => `“${value.replace(/[ \u00A0]/g, "·").replace(/[\u200B\u2060\uFEFF]/g, "[hidden]")}”`;

function Values({ change }: { change: Change }) {
  return (
    <span className="min-w-0 break-words whitespace-pre-wrap">
      <strong>Row {change.row}, {change.columnName}</strong>
      <br />Original: {show(change.original)}
      <br />New: {show(change.value)}
      <br /><span className="text-slate-600">{change.reasons.join("; ")}</span>
    </span>
  );
}

export function Cleanup({ suggestions, approvals, onChange }: {
  suggestions: Change[];
  approvals: Approvals;
  onChange: (approvals: Approvals) => void;
}) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(suggestions.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const shown = suggestions.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const chosen = suggestions.filter((s) => selected.has(s.id));
  const approved = Object.values(approvals).sort((a, b) => a.row - b.row || a.column - b.column);
  const button = "rounded border border-slate-400 px-3 py-1 disabled:opacity-40";

  return (
    <div className="space-y-3">
      <h3 className="font-semibold">Suggested cleanup</h3>
      <p className="text-sm text-slate-600">Nothing changes until you approve it. Dots (·) show spaces. Your file is not edited.</p>
      {suggestions.length === 0 ? <p className="text-sm">No suggestions.</p> : (
        <>
          <div className="flex flex-wrap gap-2 text-sm">
            <button type="button" className={button}
              onClick={() => setSelected(new Set([...selected, ...shown.map((s) => s.id)]))}>Select this page</button>
            <button type="button" className={button} disabled={chosen.length === 0}
              onClick={() => setSelected(new Set())}>Clear selection</button>
            <button type="button" className={button} disabled={chosen.length === 0}
              onClick={() => {
                onChange({ ...approvals, ...Object.fromEntries(chosen.map((c) => [c.id, c])) });
                setSelected(new Set());
              }}>Approve selected ({chosen.length})</button>
          </div>
          <ul className="space-y-2 text-sm">
            {shown.map((s) => (
              <li key={s.id}>
                <label className="flex gap-2 border border-slate-300 p-2">
                  <input type="checkbox" checked={selected.has(s.id)} aria-label={`Select row ${s.row}, ${s.columnName}`}
                    onChange={(e) => {
                      const next = new Set(selected);
                      if (e.target.checked) next.add(s.id);
                      else next.delete(s.id);
                      setSelected(next);
                    }} />
                  <Values change={s} />
                </label>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-3 text-sm">
            <button type="button" className={button} disabled={current === 0} onClick={() => setPage(current - 1)}>Earlier suggestions</button>
            <span>{suggestions.length} suggestion(s), page {current + 1} of {pages}</span>
            <button type="button" className={button} disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>More suggestions</button>
          </div>
        </>
      )}

      {approved.length > 0 && (
        <details open className="border-l-4 border-teal-700 bg-teal-50 p-3 text-sm">
          <summary className="font-semibold">{approved.length} approved change(s)</summary>
          <button type="button" className={`${button} mt-2`} onClick={() => onChange({})}>Undo all</button>
          <ul className="mt-2 max-h-72 space-y-2 overflow-y-auto">
            {approved.map((c) => (
              <li key={c.id} className="flex items-start justify-between gap-2">
                <Values change={c} />
                <button type="button" className={button} aria-label={`Undo row ${c.row}, ${c.columnName}`}
                  onClick={() => {
                    const next = { ...approvals };
                    delete next[c.id];
                    onChange(next);
                  }}>Undo</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
