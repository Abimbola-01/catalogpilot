import { useState } from "react";
import type { GenerateResponse } from "@catalogpilot/shared";
import type { Mapping } from "../csv/mapping";
import { columnLabel, type Catalogue } from "../csv/parse";
import type { Finding } from "../quality/analyse";
import type { DuplicateGroup } from "../quality/duplicates";
import { buildExport, buildReport, CONTENT, review, type Decision, type Decisions, type Item } from "../review/export";

interface Props {
  catalogue: Catalogue; original: Catalogue; mapping: Mapping; findings: Finding[]; duplicates: DuplicateGroup[];
  suggestions: Record<number, GenerateResponse>;
}
const button = "rounded border border-slate-400 px-3 py-1 disabled:opacity-40";
const STATUS = {
  approved: ["Approved", "border-green-700 bg-green-100 text-green-900"],
  pending: ["Pending", "border-amber-600 bg-amber-100 text-amber-900"],
  rejected: ["Rejected", "border-red-700 bg-red-100 text-red-900"],
} as const;

function download(name: string, text: string, type: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function Review({ catalogue, original, mapping, findings, duplicates, suggestions }: Props) {
  const [decisions, setDecisions] = useState<Decisions>({});
  const [page, setPage] = useState(0);
  const items = review(catalogue, mapping, findings, duplicates, decisions);
  const approved = items.filter((i) => i.status === "approved").length;
  const clean = items.filter((i) => i.status === "pending" && !i.critical.length);
  const pages = Math.ceil(items.length / 5);
  const update = (item: Item, change: Partial<Decision>) =>
    setDecisions((all) => ({ ...all, [item.row.number]: { ...(all[item.row.number] ?? { drafts: {} }), ...change } }));

  return (
    <section aria-labelledby="review-title" className="space-y-3 text-sm">
      <h2 id="review-title" className="text-xl font-semibold">Review, approve and export</h2>
      <p>Only approved products are exported. Editing a product or its data cancels its approval. Reloading the page loses your work.</p>
      <p role="status">{approved} of {items.length} approved</p>
      <button type="button" className={button} disabled={!clean.length}
        onClick={() => { if (window.confirm(`Approve ${clean.length} products with no critical issues? This includes any text you added to them.`))
          clean.forEach((i) => update(i, { approved: i.signature, rejected: false })); }}>
        Approve all without critical issues ({clean.length})
      </button>

      {items.slice(page * 5, page * 5 + 5).map((item) => {
        const { row, decision } = item;
        const before = original.rows.find((r) => r.number === row.number)!;
        const ai = suggestions[row.number];
        const setDraft = (kind: string, text: string) => update(item, { drafts: { ...decision.drafts, [kind]: text } });
        return (
          <article key={row.number} aria-label={`Review row ${row.number}`} className="space-y-2 border border-slate-300 p-3 break-words">
            <h3 className="font-semibold">Row {row.number}: {item.status}</h3>
            <details>
              <summary>Your product information</summary>
              {row.cells.map((v, n) => (
                <p key={n}>{columnLabel(catalogue.headers, n)}: {v || "(empty)"}{before.cells[n] !== v && ` (uploaded as “${before.cells[n]}”)`}</p>
              ))}
            </details>
            {item.warnings.length > 0 && <p className="bg-amber-50 p-2">Warnings: {item.warnings.join("; ")}</p>}
            {item.critical.length > 0 && (
              <div className="bg-red-50 p-2">
                <strong>Critical issues</strong>
                <ul className="list-disc pl-5">{item.critical.map((c) => <li key={c}>{c}</li>)}</ul>
                <label><input type="checkbox" className="mr-1" checked={decision.override === item.signature}
                  onChange={(e) => update(item, { override: e.target.checked ? item.signature : undefined })} />
                  I checked these and want to allow this product</label>
              </div>
            )}
            {CONTENT.map(([kind, label]) => {
              const suggestion = ai?.suggestions.find((s) => s.kind === kind);
              const source = kind === "title" ? mapping.name : kind === "description" ? mapping.description : undefined;
              return (
                <div key={kind}>
                  <label className="block">{label}
                    <textarea className="block w-full rounded border border-slate-400 p-1" rows={kind === "description" ? 3 : 1}
                      aria-label={`${label} row ${row.number}`} value={decision.drafts[kind] ?? ""} onChange={(e) => setDraft(kind, e.target.value)} />
                  </label>
                  {suggestion && <p className="text-slate-600">AI suggestion (not approved): {suggestion.text}{" "}
                    <button type="button" className={button} onClick={() => setDraft(kind, suggestion.text)}>Use</button></p>}
                  {source !== undefined && <button type="button" className={button} onClick={() => setDraft(kind, before.cells[source] ?? "")}>Restore original</button>}{" "}
                  {decision.drafts[kind] && <button type="button" className={button} onClick={() => setDraft(kind, "")}>Reject text</button>}
                </div>
              );
            })}
            <button type="button" className={button} aria-label={`Approve row ${row.number}`}
              disabled={item.critical.length > 0 && decision.override !== item.signature}
              onClick={() => update(item, { approved: item.signature, rejected: false })}>Approve product</button>{" "}
            <button type="button" className={button} onClick={() => update(item, { rejected: true, approved: undefined })}>Reject product</button>{" "}
            <span role="status" className={`inline-block rounded border px-2 py-1 font-semibold ${STATUS[item.status][1]}`}>{STATUS[item.status][0]}</span>
          </article>
        );
      })}
      <p>
        <button type="button" className={button} disabled={page === 0} onClick={() => setPage(page - 1)}>Previous to review</button>{" "}
        Review page {page + 1} of {pages}{" "}
        <button type="button" className={button} disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next to review</button>
      </p>
      <button type="button" className={button} disabled={!approved}
        onClick={() => download("catalogpilot-export.csv", buildExport(catalogue, items).csv, "text/csv")}>Download approved CSV</button>{" "}
      <button type="button" className={button}
        onClick={() => download("catalogpilot-report.txt", buildReport(catalogue, mapping, items, findings, duplicates), "text/plain")}>Download validation report</button>
    </section>
  );
}
