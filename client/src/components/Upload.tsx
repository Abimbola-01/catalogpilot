import { useEffect, useState } from "react";

export function Upload({ busy, onFile, onReject }: {
  busy: boolean;
  onFile: (file: File) => void;
  onReject: (message: string) => void;
}) {
  const [over, setOver] = useState(false);

  // A file dropped beside the box must not make the browser navigate away.
  useEffect(() => {
    const stop = (e: Event) => e.preventDefault();
    window.addEventListener("dragover", stop);
    window.addEventListener("drop", stop);
    return () => {
      window.removeEventListener("dragover", stop);
      window.removeEventListener("drop", stop);
    };
  }, []);

  function take(files: FileList | null) {
    if (!files?.length || busy) return;
    if (files.length > 1) onReject("Add one file at a time.");
    else onFile(files[0]!);
  }

  return (
    <div
      data-testid="dropzone"
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}
      className={`border-2 border-dashed p-8 text-center ${over ? "border-teal-700 bg-teal-50" : "border-slate-300"}`}
    >
      <label className="block">
        <span className="mb-3 block text-lg font-semibold">Drop a CSV file here, or choose one</span>
        <input type="file" accept=".csv,.tsv" disabled={busy} className="mx-auto block max-w-full"
          onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
      </label>
      <p className="mt-3 text-sm text-slate-600">
        CSV or TSV, up to 5 MB, 5,000 rows and 100 columns. The file is read in your browser and is not sent anywhere.
      </p>
    </div>
  );
}
