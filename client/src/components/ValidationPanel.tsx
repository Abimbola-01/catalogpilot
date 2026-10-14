import { useEffect, useState } from "react";
import type { FieldId } from "../../../server/src/mapping/types";
import type { ValidationReportResponse } from "../../../server/src/validation/types";
import { validateCatalogue } from "../api";

interface Props {
  csvText: string;
  mapping: (FieldId | null)[];
}

type Load = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; report: ValidationReportResponse };

const SHOWN_ISSUES = 100;

export default function ValidationPanel({ csvText, mapping }: Props) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    setLoad({ kind: "loading" });
    validateCatalogue(csvText, mapping)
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

  if (load.kind === "loading") return <p className="mt-6 text-sm text-slate-600">Checking your data…</p>;
  if (load.kind === "error") {
    return (
      <p role="alert" className="mt-6 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
        {load.message}
      </p>
    );
  }

  const { report } = load;
  const shown = report.issues.slice(0, SHOWN_ISSUES);

  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">3. Data check</h2>
      <p className="mt-1 text-sm text-slate-600">
        Nothing has been changed. These checks only point out rows that need your attention. &ldquo;Ready&rdquo; means
        these checks found nothing; more checks come later.
      </p>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-green-300 bg-green-50 px-3 py-3">
          <p className="text-2xl font-bold text-green-800">{report.rowsReady}</p>
          <p className="text-sm text-green-800">Ready</p>
        </div>
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-3">
          <p className="text-2xl font-bold text-amber-900">{report.rowsNeedReview}</p>
          <p className="text-sm text-amber-900">Need review</p>
        </div>
        <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-3">
          <p className="text-2xl font-bold text-red-800">{report.rowsBlocked}</p>
          <p className="text-sm text-red-800">Blocked (fix before use)</p>
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-500">{report.totalRows} product rows checked.</p>

      {report.byCode.length === 0 ? (
        <p className="mt-4 rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">
          No problems found by these checks.
        </p>
      ) : (
        <>
          <ul className="mt-4 space-y-1 text-sm">
            {report.byCode.map((entry) => (
              <li key={entry.code}>
                <span
                  className={
                    "mr-2 rounded px-1.5 py-0.5 text-xs " +
                    (entry.severity === "error" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900")
                  }
                >
                  {entry.severity === "error" ? "Error" : "Warning"}
                </span>
                {entry.label}: {entry.count}
              </li>
            ))}
          </ul>

          <div className="mt-4 overflow-x-auto rounded-lg border border-slate-300 bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-3 py-2 font-medium">Row</th>
                  <th className="px-3 py-2 font-medium">Column</th>
                  <th className="px-3 py-2 font-medium">Problem</th>
                  <th className="px-3 py-2 font-medium">Value in your file</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {shown.map((issue, index) => (
                  <tr key={index} className={issue.severity === "error" ? "bg-red-50" : undefined}>
                    <td className="px-3 py-2 text-slate-500">{issue.row}</td>
                    <td className="whitespace-nowrap px-3 py-2">{issue.header?.trim() || (issue.column ? `Column ${issue.column}` : "-")}</td>
                    <td className="px-3 py-2">{issue.message}</td>
                    <td className="max-w-[14rem] truncate px-3 py-2 text-slate-600" title={issue.value ?? ""}>
                      {issue.value ?? <span className="text-slate-400">-</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {report.totalIssueCount > shown.length && (
            <p className="mt-2 text-sm text-slate-600">
              Showing the first {shown.length} of {report.totalIssueCount} problems.
            </p>
          )}
        </>
      )}
    </section>
  );
}
