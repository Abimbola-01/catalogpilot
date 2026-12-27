import { useEffect, useState } from "react";
import type { HealthResponse } from "@catalogpilot/shared";

const pages = [
  { hash: "#workspace", label: "Workspace", title: "Catalogue workspace" },
  { hash: "#about", label: "About", title: "About CatalogPilot" },
];

function ServerStatus() {
  const [status, setStatus] = useState("Checking server…");
  useEffect(() => {
    fetch("/api/health")
      .then(async (res) => {
        const body = (await res.json()) as HealthResponse;
        setStatus(res.ok && body.status === "ok" ? "Server connected" : "Server unavailable");
      })
      .catch(() => setStatus("Server unavailable"));
  }, []);
  return <p role="status" className="text-sm">{status}</p>;
}

export function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const update = () => setHash(window.location.hash);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const page = pages.find((p) => p.hash === hash) ?? pages[0]!;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-teal-950 px-6 py-4 text-white">
        <span className="text-xl font-bold">CatalogPilot</span>
        <nav className="flex gap-2">
          {pages.map((p) => (
            <a key={p.hash} href={p.hash} aria-current={p === page ? "page" : undefined}
              className="rounded px-3 py-1 aria-[current=page]:bg-amber-300 aria-[current=page]:text-teal-950">
              {p.label}
            </a>
          ))}
        </nav>
        <ServerStatus />
      </header>
      <main className="mx-auto max-w-4xl px-6 py-10">
        <h1 className="mb-6 text-3xl font-bold">{page.title}</h1>
        {page.hash === "#about" ? (
          <p className="max-w-prose">CatalogPilot helps online sellers turn messy product spreadsheets into accurate, consistent catalogues. You approve every change before export.</p>
        ) : (
          <section className="border-2 border-dashed border-slate-300 p-10 text-center">
            <h2 className="text-lg font-semibold">No catalogue yet</h2>
            <p className="mt-2 text-slate-600">CSV upload is not available yet. It is the next feature to be built.</p>
          </section>
        )}
      </main>
    </div>
  );
}
