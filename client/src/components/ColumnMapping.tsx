import { FIELDS, validateMapping, type Mapping } from "../csv/mapping";
import { columnLabel, type Catalogue } from "../csv/parse";

export function ColumnMapping({ catalogue, mapping, onChange }: {
  catalogue: Catalogue;
  mapping: Mapping;
  onChange: (mapping: Mapping) => void;
}) {
  const issues = validateMapping(catalogue, mapping);
  const hasErrors = issues.some((i) => i.level === "error");
  const columns = Array.from({ length: catalogue.columnCount }, (_, i) => i);
  const used = new Set(Object.values(mapping));
  const unmapped = columns.filter((i) => !used.has(i));
  const sample = (i: number) => catalogue.rows.find((r) => r.cells[i]?.trim())?.cells[i];

  return (
    <section aria-labelledby="mapping-title">
      <h2 id="mapping-title" className="text-xl font-semibold">Match your columns</h2>
      <p className="mt-1 text-slate-600">Nothing is matched for you. Check the example under each choice.</p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {FIELDS.map((field) => {
          const chosen = mapping[field.key];
          return (
            <div key={field.key} className="min-w-0">
              <label className="block font-medium" htmlFor={`map-${field.key}`}>
                {field.label}{"required" in field ? " (required)" : ""}
              </label>
              <select id={`map-${field.key}`} className="mt-1 block w-full rounded border border-slate-400 bg-white p-2 font-normal"
                value={chosen ?? ""}
                onChange={(e) => {
                  const next = { ...mapping };
                  if (e.target.value === "") delete next[field.key];
                  else next[field.key] = Number(e.target.value);
                  onChange(next);
                }}>
                <option value="">Not in this file</option>
                {columns.map((i) => <option key={i} value={i}>{columnLabel(catalogue.headers, i)}</option>)}
              </select>
              {chosen !== undefined && (
                <p className="mt-1 truncate text-sm text-slate-600">Example: {sample(chosen) ?? "no values"}</p>
              )}
            </div>
          );
        })}
      </div>

      {unmapped.length > 0 && (
        <p className="mt-4 text-sm break-words">
          Kept as they are: {unmapped.map((i) => columnLabel(catalogue.headers, i)).join(", ")}
        </p>
      )}

      <div className="mt-4" aria-live="polite">
        <h3 className="font-semibold">
          {hasErrors ? "Mapping is not complete" : `Mapping is complete, ${issues.length} item(s) to review`}
        </h3>
        <ul className="mt-2 space-y-1 text-sm">
          {issues.map((issue) => (
            <li key={issue.message} className={issue.level === "error" ? "text-red-700" : ""}>
              {issue.message}
              {issue.rows && ` Rows: ${issue.rows.slice(0, 10).join(", ")}${issue.rows.length > 10 ? "…" : ""}`}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
