import { useState } from "react";
import { validateMapping, type Mapping } from "../csv/mapping";
import { CsvError, DELIMITERS, readCatalogue, type Catalogue } from "../csv/parse";
import { JobPanel } from "./JobPanel";
import { ColumnMapping } from "./ColumnMapping";
import { Preview } from "./Preview";
import { QualityReport } from "./QualityReport";
import { Upload } from "./Upload";

interface Loaded { file: File; catalogue: Catalogue; id: number }

export function Workspace() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [mapping, setMapping] = useState<Mapping>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load(file: File, delimiter = "") {
    setBusy(true);
    setError("");
    // Let the browser draw the "Reading" message before the parser takes over.
    await new Promise((resolve) => setTimeout(resolve, 30));
    try {
      const catalogue = await readCatalogue(file, delimiter);
      setLoaded({ file, catalogue, id: Date.now() });
      setMapping({});
    } catch (e) {
      // A failed upload leaves the current catalogue in place.
      setError(e instanceof CsvError ? e.message : "The file could not be read. Try saving it again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <JobPanel file={loaded?.file.name} rows={loaded?.catalogue.rows.length} />
      {!loaded && (
        <p className="text-slate-600"><strong className="text-slate-900">No catalogue yet.</strong> Add your product spreadsheet to begin.</p>
      )}
      <Upload busy={busy} onFile={(f) => void load(f)} onReject={setError} />
      {busy && <p role="status">Reading file…</p>}
      {error && <p role="alert" className="border-l-4 border-red-600 bg-red-50 p-3">{error}</p>}

      {loaded && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-semibold break-all">{loaded.file.name}</p>
            <label className="text-sm">
              Separator{" "}
              <select className="rounded border border-slate-400 bg-white p-1" disabled={busy}
                value={loaded.catalogue.delimiter}
                onChange={(e) => void load(loaded.file, e.target.value)}>
                {DELIMITERS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </label>
          </div>
          <p className="text-sm text-slate-600">
            Uploading another file or changing the separator clears your column choices and approved changes. Reloading the page clears everything.
          </p>
          <Preview key={loaded.id} catalogue={loaded.catalogue} />
          <ColumnMapping catalogue={loaded.catalogue} mapping={mapping} onChange={setMapping} />
          {!validateMapping(loaded.catalogue, mapping).some((i) => i.level === "error") && (
            <QualityReport key={`report-${loaded.id}`} catalogue={loaded.catalogue} mapping={mapping} />
          )}
        </>
      )}
    </div>
  );
}
