import { useState } from "react";
import { columnLabel, type Catalogue } from "../csv/parse";

const PAGE_SIZE = 25;

export function Preview({ catalogue }: { catalogue: Catalogue }) {
  const [page, setPage] = useState(0);
  const { headers, rows, columnCount, warnings } = catalogue;
  const pages = Math.ceil(rows.length / PAGE_SIZE);
  const columns = Array.from({ length: columnCount }, (_, i) => i);
  const empty = rows.reduce((n, r) => n + columns.filter((i) => (r.cells[i] ?? "").trim() === "").length, 0);

  return (
    <section aria-labelledby="preview-title">
      <h2 id="preview-title" className="text-xl font-semibold">Preview</h2>
      <p className="mt-1 text-slate-600">{rows.length} rows, {columnCount} columns, {empty} empty cells</p>

      {warnings.length > 0 && (
        <details open className="mt-3 border-l-4 border-amber-400 bg-amber-50 p-3">
          <summary className="font-semibold">{warnings.length} parsing warning(s)</summary>
          <ul className="mt-2 max-h-40 overflow-y-auto text-sm">
            {warnings.slice(0, 100).map((w, i) => (
              <li key={i}>{w.row === undefined ? "" : `Row ${w.row}: `}{w.message}</li>
            ))}
            {warnings.length > 100 && <li>And {warnings.length - 100} more.</li>}
          </ul>
        </details>
      )}

      <div className="mt-3 overflow-x-auto border border-slate-300">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="bg-slate-100">
            <tr>
              <th scope="col" className="px-3 py-2">Row</th>
              {columns.map((i) => (
                <th scope="col" key={i} className="min-w-32 px-3 py-2">
                  {i < headers.length ? columnLabel(headers, i) : `Extra column ${i + 1}`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((row) => (
              <tr key={row.number} className="border-t border-slate-200 align-top">
                <th scope="row" className="px-3 py-2 font-normal text-slate-500">{row.number}</th>
                {columns.map((i) => (
                  <td key={i} className="max-w-64 px-3 py-2">
                    {(row.cells[i] ?? "").trim() === ""
                      ? <span className="text-slate-400 italic">empty</span>
                      : <div className="max-h-24 overflow-y-auto break-words whitespace-pre-wrap">{row.cells[i]}</div>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex items-center gap-3 text-sm">
        <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}
          className="rounded border border-slate-400 px-3 py-1 disabled:opacity-40">Previous</button>
        <span>Page {page + 1} of {pages}</span>
        <button type="button" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}
          className="rounded border border-slate-400 px-3 py-1 disabled:opacity-40">Next</button>
      </div>
    </section>
  );
}
