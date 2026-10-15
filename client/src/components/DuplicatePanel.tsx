import { useEffect, useState } from "react";
import type { DuplicateConfidence, DuplicateReportResponse } from "../../../server/src/duplicates/types";
import type { FieldId } from "../../../server/src/mapping/types";
import { findDuplicates } from "../api";

interface Props {
  csvText: string;
  mapping: (FieldId | null)[];
}

type Load = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; report: DuplicateReportResponse };

const SHOWN_GROUPS = 30;

const COLUMNS: { field: FieldId; label: string }[] = [
  { field: "sku", label: "SKU" },
  { field: "productName", label: "Product name" },
  { field: "brand", label: "Brand" },
  { field: "model", label: "Model" },
  { field: "storage", label: "Storage" },
  { field: "condition", label: "Condition" },
  { field: "price", label: "Price" },
  { field: "stock", label: "Stock" },
];

const COMPARED_LABELS: Partial<Record<FieldId, string>> = {
  brand: "brand",
  model: "model number",
  storage: "storage",
  condition: "condition",
  price: "price",
};

const BADGES: Record<DuplicateConfidence, { text: string; style: string }> = {
  exact: { text: "Same title", style: "bg-red-100 text-red-800" },
  likely: { text: "Very likely", style: "bg-amber-200 text-amber-900" },
  possible: { text: "Possible", style: "bg-amber-100 text-amber-900" },
};

const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, " ");

export default function DuplicatePanel({ csvText, mapping }: Props) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    setLoad({ kind: "loading" });
    findDuplicates(csvText, mapping)
      .then((report) => {
        if (!cancelled) setLoad({ kind: "ready", report });
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoad({ kind: "error", message: err instanceof Error ? err.message : "Something went wrong." });
      });
    return () => {
      cancelled = true;
    };
  }, [csvText, mapping]);

  if (load.kind === "loading") return <p className="mt-6 text-sm text-slate-600">Looking for possible duplicates…</p>;
  if (load.kind === "error") {
    return (
      <p role="alert" className="mt-6 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
        {load.message}
      </p>
    );
  }
  return <DuplicateReportView report={load.report} />;
}

/** Pure display of a duplicates report (no fetching), so it can be rendered and checked on its own. */
export function DuplicateReportView({ report }: { report: DuplicateReportResponse }) {
  const shown = report.groups.slice(0, SHOWN_GROUPS);
  const compared = report.comparedFields.map((field) => COMPARED_LABELS[field]).filter(Boolean);

  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">5. Possible duplicates</h2>
      <p className="mt-1 text-sm text-slate-600">
        Rows that might be the same product, grouped so you can decide. Nothing is merged or deleted, and CatalogPilot
        does not choose which row is right. Rows with a different storage size, model number or brand are treated as
        different products. {report.rowsChecked} rows compared
        {report.rowsSkipped > 0 && <>; {report.rowsSkipped} skipped (shifted cells or no product name)</>}.
        {compared.length > 0 && <> Also compared: {compared.join(", ")}.</>}
      </p>

      {report.incomplete && (
        <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          This file is very large or repetitive, so some possible duplicates may not be shown.
        </p>
      )}

      {report.groupCount === 0 ? (
        <p className="mt-3 rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">
          No possible duplicates found.
        </p>
      ) : (
        <>
          <p className="mt-3 text-sm">
            <span className="font-medium">{report.groupCount}</span> {report.groupCount === 1 ? "group" : "groups"} of
            possible duplicates ({report.rowsInGroups} rows). Cells that differ between rows are highlighted.
          </p>

          <div className="mt-3 space-y-4">
            {shown.map((group, index) => {
              const badge = BADGES[group.confidence];
              const columns = COLUMNS.filter((column) => group.rows.some((row) => row.values[column.field] !== undefined));
              const differing = new Set(
                columns
                  .filter((column) => new Set(group.rows.map((row) => normalize(row.values[column.field] ?? ""))).size > 1)
                  .map((column) => column.field),
              );

              return (
                <div key={index} className="rounded-lg border border-slate-300 bg-white">
                  <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-3 py-2 text-sm">
                    <span className={`rounded px-1.5 py-0.5 text-xs ${badge.style}`}>{badge.text}</span>
                    {group.reasons.filter((reason) => reason !== badge.text).length > 0 && (
                      <span className="text-slate-700">{group.reasons.filter((reason) => reason !== badge.text).join(" · ")}</span>
                    )}
                    <span className="text-slate-500">({group.totalRows} rows)</span>
                  </div>
                  {group.notes.length > 0 && (
                    <ul className="list-disc space-y-0.5 px-8 py-2 text-sm text-amber-900">
                      {group.notes.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  )}
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-left text-sm">
                      <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
                        <tr>
                          <th className="px-3 py-2 font-medium">Row</th>
                          {columns.map((column) => (
                            <th key={column.field} className="whitespace-nowrap px-3 py-2 font-medium">
                              {column.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {group.rows.map((row) => (
                          <tr key={row.rowNumber}>
                            <td className="px-3 py-2 text-slate-500">{row.rowNumber}</td>
                            {columns.map((column) => (
                              <td
                                key={column.field}
                                className={
                                  "max-w-[16rem] truncate px-3 py-2 " +
                                  (differing.has(column.field) ? "bg-amber-50 font-medium" : "")
                                }
                                title={row.values[column.field] ?? ""}
                              >
                                {row.values[column.field]?.trim() ? row.values[column.field] : <span className="text-slate-400">-</span>}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {group.totalRows > group.rows.length && (
                    <p className="px-3 py-2 text-xs text-slate-500">
                      and {group.totalRows - group.rows.length} more rows in this group
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          {report.groupCount > shown.length && (
            <p className="mt-2 text-sm text-slate-600">
              Showing the first {shown.length} of {report.groupCount} groups, strongest first.
            </p>
          )}
        </>
      )}
    </section>
  );
}
