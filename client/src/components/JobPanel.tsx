import { useState } from "react";
import { canDeliver, CHECKLIST, newJob, overLimit, PACKAGES, STATUSES, type Job } from "../jobs/job";

const KEY = "catalogpilot-job";
const field = "rounded border border-slate-400 bg-white p-1";

function saved(): Job {
  try {
    return { ...newJob(), ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Job>) };
  } catch {
    return newJob();
  }
}

/** Tracks one paid job. Holds no product data; use a code such as CP-001, not a customer's name. */
export function JobPanel({ file, rows }: { file?: string; rows?: number }) {
  const [job, setJob] = useState(saved);
  const current: Job = { ...job, file: file ?? job.file, rows: rows ?? job.rows };
  const save = (next: Job) => {
    // A job cannot stay "Delivered" once a delivery requirement is missing.
    if (next.status === "Delivered" && !canDeliver(next)) next = { ...next, status: "In review" };
    setJob(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* the download still works */ }
  };
  const download = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([JSON.stringify(current, null, 2)], { type: "application/json" }));
    link.download = `${current.ref.replace(/[^\w-]/g, "_") || "job"}-record.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  return (
    <details className="border border-slate-300 p-3 text-sm">
      <summary className="font-semibold">Job sheet {current.ref && `${current.ref}: ${current.status}`}</summary>
      <div className="mt-2 flex flex-wrap gap-3">
        <label>Job reference <input className={field} value={current.ref} onChange={(e) => save({ ...current, ref: e.target.value })} /></label>
        <label>Package <select className={field} value={current.packageId} onChange={(e) => save({ ...current, packageId: e.target.value })}>
          {PACKAGES.map((p) => <option key={p.id} value={p.id}>{p.label} (up to {p.limit})</option>)}
        </select></label>
        <label>Status <select className={field} value={current.status} onChange={(e) => save({ ...current, status: e.target.value })}>
          {STATUSES.map((s) => <option key={s} disabled={s === "Delivered" && !canDeliver(current)}>{s}</option>)}
        </select></label>
        <label>Minutes worked <input type="number" min="0" className={field} value={current.minutes} onChange={(e) => save({ ...current, minutes: e.target.value })} /></label>
      </div>
      <p className="my-2 break-all">File: {current.file || "none"} ({current.rows} products)</p>
      {overLimit(current) && <p role="alert" className="bg-amber-50 p-2">This file has more products than the package allows.</p>}
      {CHECKLIST.map((c) => (
        <label key={c} className="block"><input type="checkbox" className="mr-1" checked={current.done.includes(c)}
          onChange={(e) => save({ ...current, done: e.target.checked ? [...current.done, c] : current.done.filter((d) => d !== c) })} />{c}</label>
      ))}
      <button type="button" className={`${field} mt-2 mr-2`} onClick={download}>Download job record</button>
      <button type="button" className={`${field} mt-2`} onClick={() => { if (window.confirm("Clear this job sheet? Download the record first.")) save(newJob()); }}>New job</button>
    </details>
  );
}
