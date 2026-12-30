import { useEffect, useRef, useState } from "react";
import type { AiStatus, ContentKind, GenerateResponse } from "@catalogpilot/shared";
import { fetchStatus, generate, RequestError } from "../ai/api";
import { productFacts } from "../ai/facts";
import { FIELDS, type Mapping } from "../csv/mapping";
import type { Catalogue, Row } from "../csv/parse";

const KINDS: [ContentKind, string][] = [
  ["title", "Product title"], ["description", "Product description"], ["seoTitle", "SEO title"],
  ["metaDescription", "Meta description"], ["whatsapp", "WhatsApp caption"], ["social", "Social media caption"],
];
const label = (kind: ContentKind) => KINDS.find(([k]) => k === kind)![1];
const PAGE_SIZE = 10;
/** Most products one click can send. */
export const MAX_SELECTED = 10;

interface Result {
  busy?: boolean;
  error?: string;
  data?: GenerateResponse;
  /** The facts and types sent, to spot later edits. */
  sent?: { kinds: ContentKind[]; facts: string };
}

export function AiContent({ catalogue, mapping, onData }: { catalogue: Catalogue; mapping: Mapping; onData?: (row: number, data: GenerateResponse) => void }) {
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [kinds, setKinds] = useState<ContentKind[]>(["title", "description", "seoTitle", "metaDescription"]);
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [results, setResults] = useState<Record<number, Result>>({});
  const [running, setRunning] = useState(false);
  const [page, setPage] = useState(0);
  const stop = useRef(false);

  useEffect(() => {
    stop.current = false;
    fetchStatus().then(setStatus).catch(() => setStatus(null));
    // A new upload removes this screen. Do not keep sending the old file's products.
    return () => { stop.current = true; };
  }, []);

  const pages = Math.ceil(catalogue.rows.length / PAGE_SIZE);
  const button = "rounded border border-slate-400 px-3 py-1 disabled:opacity-40";
  const set = (row: number, next: (old: Result) => Result) =>
    setResults((all) => ({ ...all, [row]: next(all[row] ?? {}) }));

  async function run(rows: Row[]) {
    stop.current = false;
    setRunning(true);
    for (const row of rows) {
      if (stop.current) break;
      const { facts, redacted } = productFacts(row, mapping, kinds);
      if (!facts.name) {
        set(row.number, (old) => ({ ...old, error: "This product has no name, so nothing was sent." }));
        continue;
      }
      set(row.number, (old) => ({ ...old, busy: true, error: undefined }));
      try {
        const data = await generate({ product: facts, kinds });
        if (redacted) data.warnings.unshift("A phone number or email address was removed before sending.");
        onData?.(row.number, data);
        set(row.number, () => ({ data, sent: { kinds, facts: JSON.stringify(facts) } }));
      } catch (e) {
        // Earlier suggestions stay when a new attempt fails.
        set(row.number, (old) => ({ ...old, busy: false, error: e instanceof Error ? e.message : "Generation failed." }));
        if (e instanceof RequestError && [429, 503].includes(e.status)) break;
      }
    }
    setRunning(false);
  }

  const chosen = catalogue.rows.filter((r) => selected.has(r.number));
  const ready = !!status?.configured && kinds.length > 0 && !running;

  return (
    <section aria-labelledby="ai-title" className="space-y-3">
      <h2 id="ai-title" className="text-xl font-semibold">AI suggestions</h2>
      <p className="text-sm text-slate-600">
        Suggestions are shown beside your data and never replace it. Generating sends the name, brand, model, category,
        description, storage, condition, warranty and availability of that product to the AI service (price and currency
        too for captions). Automatic checks miss some false claims, so read every suggestion.
      </p>
      <p role="status" className="text-sm">
        {!status ? "AI status unknown. Check the server is running." : !status.configured ? "AI is not set up on the server."
          : status.provider === "mock" ? "Practice mode: fake replies, no AI is used."
          : `Using ${status.provider}${status.model ? ` (${status.model})` : ""}. Each product can cost money.`}
      </p>
      <fieldset className="flex flex-wrap gap-x-4 text-sm">
        <legend className="font-semibold">What to write</legend>
        {KINDS.map(([kind, name]) => (
          <label key={kind}>
            <input type="checkbox" className="mr-1" checked={kinds.includes(kind)}
              onChange={(e) => setKinds(e.target.checked ? [...kinds, kind] : kinds.filter((k) => k !== kind))} />
            {name}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap gap-2 text-sm">
        <button type="button" className={button} disabled={!ready || chosen.length === 0 || chosen.length > MAX_SELECTED}
          onClick={() => void run(chosen)}>Generate for selected ({chosen.length})</button>
        <button type="button" className={button} disabled={chosen.length === 0} onClick={() => setSelected(new Set())}>Clear selection</button>
        {running && <button type="button" className={button} onClick={() => { stop.current = true; }}>Stop after this product</button>}
      </div>
      {chosen.length > MAX_SELECTED && <p role="alert" className="text-sm">Select {MAX_SELECTED} products or fewer.</p>}

      <ul className="space-y-3">
        {catalogue.rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((row) => {
          const result = results[row.number] ?? {};
          const name = mapping.name === undefined ? "" : (row.cells[mapping.name] ?? "");
          const stale = result.sent && JSON.stringify(productFacts(row, mapping, result.sent.kinds).facts) !== result.sent.facts;
          return (
            <li key={row.number} className="space-y-2 border border-slate-300 p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="min-w-0 break-words">
                  <input type="checkbox" className="mr-2" aria-label={`Select product in row ${row.number}`} checked={selected.has(row.number)}
                    onChange={(e) => {
                      const next = new Set(selected);
                      if (e.target.checked) next.add(row.number);
                      else next.delete(row.number);
                      setSelected(next);
                    }} />
                  Row {row.number}: {name || "(no name)"}
                </label>
                <button type="button" className={button} disabled={!ready} onClick={() => void run([row])}
                  aria-label={`${result.data ? "Regenerate" : "Generate"} row ${row.number}`}>
                  {result.data ? "Regenerate" : "Generate"}
                </button>
              </div>
              {result.busy && <p role="status">Generating…</p>}
              {result.error && <p role="alert" className="text-red-700">{result.error}</p>}
              {result.data && (
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold">Your product data (sent)</h3>
                    <dl>
                      {FIELDS.filter((f) => f.key in result.data!.original).map((f) => (
                        <div key={f.key}>
                          <dt className="text-slate-600">{f.label}</dt>
                          <dd className="break-words whitespace-pre-wrap">{(result.data!.original as Record<string, string>)[f.key]}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                  <div className="min-w-0 space-y-2">
                    <h3 className="font-semibold">AI suggestions (not applied)</h3>
                    {stale && <p className="bg-amber-50 p-2">Your product data changed after this was written. Regenerate it.</p>}
                    {result.data.suggestions.map((s) => (
                      <div key={s.kind} className={s.problems.length ? "border-l-4 border-red-600 bg-red-50 p-2" : "border-l-4 border-teal-700 p-2"}>
                        <p className="text-slate-600">{label(s.kind)}</p>
                        <p className="break-words whitespace-pre-wrap">{s.text}</p>
                        {s.problems.length > 0 && (
                          <><strong>Do not use as written:</strong>
                            <ul className="list-disc pl-5">{s.problems.map((p) => <li key={p}>{p}</li>)}</ul></>
                        )}
                        {s.notes.map((n) => <p key={n} className="text-slate-600">{n}</p>)}
                      </div>
                    ))}
                    {result.data.warnings.length > 0 && (
                      <ul className="list-disc bg-amber-50 py-1 pr-2 pl-6">{result.data.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {pages > 1 && (
        <div className="flex items-center gap-3 text-sm">
          <button type="button" className={button} disabled={page === 0} onClick={() => setPage(page - 1)}>Earlier products</button>
          <span>Products page {page + 1} of {pages}</span>
          <button type="button" className={button} disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Later products</button>
        </div>
      )}
    </section>
  );
}
