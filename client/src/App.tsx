import { useEffect, useState } from "react";

type HealthState =
  | { kind: "loading" }
  | { kind: "ok"; service: string; timestamp: string }
  | { kind: "error"; message: string };

export default function App() {
  const [health, setHealth] = useState<HealthState>({ kind: "loading" });

  useEffect(() => {
    fetch("/api/health")
      .then((res) => {
        if (!res.ok) throw new Error(`Server responded with ${res.status}`);
        return res.json() as Promise<{ status: string; service: string; timestamp: string }>;
      })
      .then((data) => {
        if (data.status !== "ok") throw new Error("Unexpected health response");
        setHealth({ kind: "ok", service: data.service, timestamp: data.timestamp });
      })
      .catch((err: unknown) =>
        setHealth({ kind: "error", message: err instanceof Error ? err.message : "Unknown error" }),
      );
  }, []);

  return (
    <main>
      <h1>CatalogPilot</h1>
      <p>Turn messy product spreadsheets into sales-ready catalogues.</p>
      <div className={`status ${health.kind}`}>
        {health.kind === "loading" && "Checking API…"}
        {health.kind === "ok" && `API status: ok (${health.service})`}
        {health.kind === "error" && `API unreachable: ${health.message}. Is the server running?`}
      </div>
    </main>
  );
}
