import { useEffect, useState } from "react";
import UploadPanel from "./components/UploadPanel";

type HealthState =
  | { kind: "loading" }
  | { kind: "ok"; service: string }
  | { kind: "error"; message: string };

export default function App() {
  const [health, setHealth] = useState<HealthState>({ kind: "loading" });

  useEffect(() => {
    fetch("/api/health")
      .then((res) => {
        if (!res.ok) throw new Error(res.status >= 500 ? "no response" : `status ${res.status}`);
        return res.json() as Promise<{ status: string; service: string }>;
      })
      .then((data) => {
        if (data.status !== "ok") throw new Error("Unexpected health response");
        setHealth({ kind: "ok", service: data.service });
      })
      .catch((err: unknown) =>
        setHealth({ kind: "error", message: err instanceof Error ? err.message : "Unknown error" }),
      );
  }, []);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold">CatalogPilot</h1>
        <p
          className={
            "text-xs " +
            (health.kind === "ok" ? "text-green-700" : health.kind === "error" ? "text-red-700" : "text-slate-500")
          }
        >
          {health.kind === "loading" && "Checking API…"}
          {health.kind === "ok" && `API status: ok (${health.service})`}
          {health.kind === "error" && `API unreachable (${health.message}). Is the server running? Start it with: npm run dev:server`}
        </p>
      </header>
      <p className="mt-1 text-slate-600">Turn messy product spreadsheets into sales-ready catalogues.</p>

      <UploadPanel />
    </main>
  );
}
