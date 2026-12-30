import { useMemo, useState } from "react";
import type { GenerateResponse } from "@catalogpilot/shared";
import { FIELDS, type FieldKey, type Mapping } from "../csv/mapping";
import type { Catalogue } from "../csv/parse";
import { analyse, type Finding } from "../quality/analyse";
import { applyChanges, suggestChanges, type Approvals } from "../quality/cleanup";
import { findDuplicates } from "../quality/duplicates";
import { AiContent } from "./AiContent";
import { Cleanup } from "./Cleanup";
import { Review } from "./Review";

const rowList = (rows: number[]) => `${rows.slice(0, 15).join(", ")}${rows.length > 15 ? ` and ${rows.length - 15} more` : ""}`;

function FindingList({ title, findings }: { title: string; findings: Finding[] }) {
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      {findings.length === 0 && <p className="text-sm">Nothing found by these checks.</p>}
      {findings.map((f) => (
        <details key={f.code} className="mt-2 border border-slate-300 p-2 text-sm">
          <summary>{f.title}: {f.items.length}</summary>
          <p className="mt-1 text-slate-600">{f.why}</p>
          <p className="mt-1">Rows: {rowList([...new Set(f.items.map((i) => i.row))])}</p>
          <ul className="mt-1 break-words">
            {f.items.slice(0, 20).map((item, i) => (
              <li key={i}>Row {item.row}: <span className="whitespace-pre-wrap">{item.value === "" ? "(empty)" : item.value}</span></li>
            ))}
            {f.items.length > 20 && <li>And {f.items.length - 20} more.</li>}
          </ul>
        </details>
      ))}
    </div>
  );
}

export function QualityReport({ catalogue, mapping }: { catalogue: Catalogue; mapping: Mapping }) {
  const [required, setRequired] = useState<ReadonlySet<FieldKey>>(new Set());
  const [approvals, setApprovals] = useState<Approvals>({});

  const [generated, setGenerated] = useState<Record<number, GenerateResponse>>({});

  const current = useMemo(() => applyChanges(catalogue, approvals), [catalogue, approvals]);
  const { findings, fields, notes } = useMemo(() => analyse(current, mapping, required), [current, mapping, required]);
  const duplicates = useMemo(() => findDuplicates(current, mapping), [current, mapping]);
  const suggestions = useMemo(() => suggestChanges(current, mapping, approvals), [current, mapping, approvals]);

  const total = current.rows.length;
  const flagged = new Set([...findings.flatMap((f) => f.items.map((i) => i.row)), ...duplicates.flatMap((d) => d.rows)]);
  const lacking = new Set(findings.filter((f) => fields.some((x) => x.required && f.code === `missing-${x.key}`))
    .flatMap((f) => f.items.map((i) => i.row)));
  const unmappedRequired = fields.some((f) => f.required && !f.mapped);
  const duplicateRows = new Set(duplicates.flatMap((d) => d.rows)).size;
  const count = (group: Finding["group"]) =>
    findings.filter((f) => f.group === group).reduce((n, f) => n + f.items.length, 0);

  const stats: [string, number | string][] = [
    ["Total products", total],
    ["Products with warnings", flagged.size],
    ["Products with nothing flagged", total - flagged.size],
    ["Products with all required fields", unmappedRequired ? 0 : total - lacking.size],
    ["Missing values", count("missing")],
    ["Data quality issues", count("quality")],
    ["Products in duplicate candidates", duplicateRows],
  ];

  return (
    <section aria-labelledby="quality-title" className="space-y-6">
      <div>
        <h2 id="quality-title" className="text-xl font-semibold">Catalogue quality report</h2>
        <p className="mt-1 text-slate-600">
          These checks find gaps and patterns. They cannot tell whether a price, model or specification is true.
          Results include the changes you have approved.
        </p>
      </div>

      <dl className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded border border-slate-300 p-3">
            <dt className="text-sm text-slate-600">{label}</dt>
            <dd className="text-2xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      <fieldset>
        <legend className="font-semibold">Required fields</legend>
        <p className="text-sm text-slate-600">Product name is always required. Tick any others your catalogue must have.</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {FIELDS.filter((f) => f.key !== "name").map((f) => (
            <label key={f.key}>
              <input type="checkbox" className="mr-1" checked={required.has(f.key)}
                onChange={(e) => {
                  const next = new Set(required);
                  if (e.target.checked) next.add(f.key);
                  else next.delete(f.key);
                  setRequired(next);
                }} />
              Require {f.label.toLowerCase()}
            </label>
          ))}
        </div>
      </fieldset>

      {notes.length > 0 && (
        <ul className="list-disc border-l-4 border-amber-400 bg-amber-50 py-2 pr-3 pl-8 text-sm break-words">
          {notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
      )}

      <div>
        <h3 className="font-semibold">Completeness by field</h3>
        <ul className="mt-1 grid gap-x-6 text-sm sm:grid-cols-2">
          {fields.map((f) => (
            <li key={f.key}>
              {f.label}{f.required ? " (required)" : ""}: {f.mapped ? `${total - f.missing} of ${total} filled` : "no column matched"}
            </li>
          ))}
        </ul>
      </div>

      <FindingList title="Missing information" findings={findings.filter((f) => f.group === "missing")} />
      <FindingList title="Data quality issues" findings={findings.filter((f) => f.group === "quality")} />

      <div>
        <h3 className="font-semibold">Duplicate candidates</h3>
        <p className="text-sm text-slate-600">
          Nothing is merged or deleted. Variants such as another colour or storage size can share a name.
        </p>
        {duplicates.length === 0 && <p className="text-sm">None found by these checks.</p>}
        <ul className="mt-2 space-y-2 text-sm">
          {duplicates.slice(0, 50).map((d) => (
            <li key={d.rows.join()} className="border border-slate-300 p-2 break-words">
              <strong>{d.kind === "exact" ? "Exact duplicate" : "Possible duplicate"}</strong>: rows {rowList(d.rows)}
              <br />Why: {d.reasons.join("; ")}
              {d.differs.length > 0 && <><br />Differs in: {d.differs.join(", ")}</>}
            </li>
          ))}
          {duplicates.length > 50 && <li>And {duplicates.length - 50} more groups.</li>}
        </ul>
      </div>

      <Cleanup suggestions={suggestions} approvals={approvals} onChange={setApprovals} />

      {/* Uses the approved values, so cleanup happens before writing. */}
      <AiContent catalogue={current} mapping={mapping}
        onData={(row, data) => setGenerated((all) => ({ ...all, [row]: data }))} />

      <Review catalogue={current} original={catalogue} mapping={mapping} findings={findings} duplicates={duplicates} suggestions={generated} />
    </section>
  );
}
