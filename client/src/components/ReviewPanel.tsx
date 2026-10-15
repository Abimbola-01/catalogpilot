import { useEffect, useState } from "react";
import type { FieldId } from "../../../server/src/mapping/types";
import type { ReviewReportResponse } from "../../../server/src/review/types";
import { reviewCatalogue } from "../api";

interface Props {
  csvText: string;
  mapping: (FieldId | null)[];
}

type Load = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; report: ReviewReportResponse };

/** "5, 8, 9 and 3 more" */
function rowList(rows: number[], total: number): string {
  const shown = rows.join(", ");
  return total > rows.length ? `${shown} and ${total - rows.length} more` : shown;
}

export default function ReviewPanel({ csvText, mapping }: Props) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    setLoad({ kind: "loading" });
    reviewCatalogue(csvText, mapping)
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

  if (load.kind === "loading") return <p className="mt-6 text-sm text-slate-600">Reviewing your catalogue…</p>;
  if (load.kind === "error") {
    return (
      <p role="alert" className="mt-6 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
        {load.message}
      </p>
    );
  }

  return <ReviewReportView report={load.report} />;
}

/** Pure display of a review report (no fetching), so it can be rendered and checked on its own. */
export function ReviewReportView({ report }: { report: ReviewReportResponse }) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">4. Catalogue review</h2>
      <p className="mt-1 text-sm text-slate-600">
        Suggestions to make your catalogue more consistent. Nothing has been changed, and CatalogPilot does not choose
        between spellings for you. {report.rowsChecked} rows reviewed
        {report.rowsSkipped > 0 && <>; {report.rowsSkipped} skipped because their cells may be shifted (see the data check)</>}.
      </p>

      <h3 className="mt-5 text-sm font-semibold text-slate-700">Missing information</h3>
      <div className="mt-2 overflow-x-auto rounded-lg border border-slate-300 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-3 py-2 font-medium">Field</th>
              <th className="px-3 py-2 font-medium">Blank cells</th>
              <th className="px-3 py-2 font-medium">Rows</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {report.missing.map((finding) => (
              <tr key={finding.fieldId}>
                <td className="whitespace-nowrap px-3 py-2 font-medium">{finding.label}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  {finding.count === 0 ? (
                    <span className="rounded bg-green-100 px-1.5 py-0.5 text-xs text-green-800">Complete</span>
                  ) : (
                    <>
                      <span
                        className={
                          "mr-2 rounded px-1.5 py-0.5 text-xs " +
                          (finding.severity === "warning" ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-700")
                        }
                      >
                        {finding.severity === "warning" ? "Review" : "Note"}
                      </span>
                      {finding.count}
                    </>
                  )}
                </td>
                <td className="px-3 py-2 text-slate-600">
                  {finding.count === 0 ? "-" : rowList(finding.rows, finding.count)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {report.notMapped.length > 0 && (
        <p className="mt-2 text-xs text-slate-500">
          No column was matched to: {report.notMapped.map((f) => f.label).join(", ")}. That is fine if your file does not
          have them.
        </p>
      )}

      <h3 className="mt-6 text-sm font-semibold text-slate-700">Same value, different spelling</h3>
      {report.spellingGroups.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600">No capitalisation or spacing differences found.</p>
      ) : (
        <ul className="mt-2 space-y-2 text-sm">
          {report.spellingGroups.map((group, index) => (
            <li key={index} className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">
              <span className="font-medium">{group.label}:</span>{" "}
              {group.variants.map((variant, i) => (
                <span key={i}>
                  {i > 0 && " · "}
                  &ldquo;{variant.value}&rdquo; ×{variant.count} (row{variant.rows.length > 1 ? "s" : ""}{" "}
                  {rowList(variant.rows, variant.count)})
                </span>
              ))}
            </li>
          ))}
        </ul>
      )}

      {report.unrecognisedConditions.length > 0 && (
        <>
          <h3 className="mt-6 text-sm font-semibold text-slate-700">Condition wording to check</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {report.unrecognisedConditions.map((item) => (
              <li key={item.value}>
                &ldquo;{item.value}&rdquo; ×{item.count} (row{item.rows.length > 1 ? "s" : ""}{" "}
                {rowList(item.rows, item.count)}). This is not a wording CatalogPilot recognises. It may be fine; please
                check it.
              </li>
            ))}
          </ul>
        </>
      )}

      {report.whitespace.length > 0 && (
        <>
          <h3 className="mt-6 text-sm font-semibold text-slate-700">Extra spaces</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {report.whitespace.map((item) => (
              <li key={item.fieldId}>
                {item.label}: {item.count} {item.count === 1 ? "cell has" : "cells have"} spaces at the start or end, or
                repeated spaces (row{item.rows.length > 1 ? "s" : ""} {rowList(item.rows, item.count)}).
              </li>
            ))}
          </ul>
        </>
      )}

      {report.valueSummaries.length > 0 && (
        <>
          <h3 className="mt-6 text-sm font-semibold text-slate-700">Values you use</h3>
          <p className="mt-1 text-xs text-slate-500">
            Look for different wordings of the same thing, such as &ldquo;new&rdquo; and &ldquo;Brand new&rdquo;.
          </p>
          <div className="mt-2 space-y-3 text-sm">
            {report.valueSummaries.map((summary) => (
              <div key={summary.fieldId}>
                <p className="font-medium">
                  {summary.label} <span className="font-normal text-slate-500">({summary.distinctCount} different)</span>
                </p>
                <p className="mt-1 flex flex-wrap gap-1.5">
                  {summary.values.map((item) => (
                    <span key={item.value} className="rounded-full border border-slate-300 bg-white px-2 py-0.5 text-xs">
                      {item.value} <span className="text-slate-500">×{item.count}</span>
                    </span>
                  ))}
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
