import type { CsvPreviewRow } from "../../../server/src/csv/types";

interface Props {
  headers: string[];
  rows: CsvPreviewRow[];
}

/** Shows original cell text exactly as uploaded. React escapes all content. */
export default function PreviewTable({ headers, rows }: Props) {
  const columnCount = Math.max(headers.length, ...rows.map((row) => row.cells.length));
  const columnIndexes = Array.from({ length: columnCount }, (_, i) => i);

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-300 bg-white">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
          <tr>
            <th className="px-3 py-2 font-medium">Row</th>
            {columnIndexes.map((i) => (
              <th key={i} className="whitespace-nowrap px-3 py-2 font-medium">
                {headers[i] !== undefined && headers[i].trim() !== "" ? headers[i] : `(column ${i + 1})`}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {rows.map((row) => (
            <tr key={row.rowNumber} className={row.cells.length !== headers.length ? "bg-amber-50" : undefined}>
              <td className="px-3 py-2 text-slate-500">{row.rowNumber}</td>
              {columnIndexes.map((i) => (
                <td key={i} className="max-w-[16rem] truncate px-3 py-2" title={row.cells[i] ?? ""}>
                  {row.cells[i] ?? <span className="text-slate-400">-</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
