import type { ContentKind } from "@catalogpilot/shared";
import Papa from "papaparse";
import { findProblems } from "../../../server/src/ai/guard";
import { productFacts } from "../ai/facts";
import { FIELDS, type Mapping } from "../csv/mapping";
import { columnLabel, type Catalogue, type Row } from "../csv/parse";
import type { Finding } from "../quality/analyse";
import type { DuplicateGroup } from "../quality/duplicates";

export const CONTENT: [ContentKind, string][] = [["title", "Product title"], ["description", "Description"],
  ["seoTitle", "SEO title"], ["metaDescription", "Meta description"], ["whatsapp", "WhatsApp caption"], ["social", "Social caption"]];
const CRITICAL = /^(cell-count|sheet-error|broken-text|price-|currency-conflict|scientific|empty-title)/;

export type Drafts = Partial<Record<ContentKind, string>>;
/** `approved` holds the signature of exactly what was approved, so any later change cancels it. */
export interface Decision { drafts: Drafts; approved?: string; rejected?: boolean; override?: string }
export type Decisions = Record<number, Decision>;
export interface Item { row: Row; decision: Decision; warnings: string[]; critical: string[]; signature: string; status: "approved" | "rejected" | "pending" }

export function review(c: Catalogue, mapping: Mapping, findings: Finding[], duplicates: DuplicateGroup[], decisions: Decisions): Item[] {
  return c.rows.map((row) => {
    const decision = decisions[row.number] ?? { drafts: {} };
    const facts = productFacts(row, mapping, ["whatsapp"]).facts;
    const warnings: string[] = [];
    const critical: string[] = [];
    for (const f of findings) {
      if (!f.items.some((i) => i.row === row.number)) continue;
      const serious = CRITICAL.test(f.code) || (f.group === "missing" && f.title.includes("(required)"));
      (serious ? critical : warnings).push(f.title);
    }
    for (const d of duplicates) if (d.rows.includes(row.number)) critical.push(`Duplicate candidate: rows ${d.rows.join(", ")}`);
    for (const [kind, label] of CONTENT) {
      const text = decision.drafts[kind]?.trim();
      if (text) critical.push(...findProblems(text, facts).map((p) => `${label}: ${p}`));
    }
    const signature = JSON.stringify([row.cells, decision.drafts, critical]);
    const status = decision.rejected ? "rejected"
      : decision.approved === signature && (!critical.length || decision.override === signature) ? "approved" : "pending";
    return { row, decision, warnings, critical, signature, status };
  });
}

/** Spreadsheet apps can run cells that start like a formula. A leading apostrophe makes them text. */
export function safeCell(value: string): string {
  if (/^[+-]?\d+(\.\d+)?$/.test(value)) return value;
  return /^[\t\r\n]|^\s*[=+\-@＝＋－＠]/.test(value) ? `'${value}` : value;
}

export function buildExport(c: Catalogue, items: Item[]) {
  const approved = items.filter((i) => i.status === "approved");
  const kinds = CONTENT.filter(([k]) => approved.some((i) => i.decision.drafts[k]?.trim()));
  const columns = Array.from({ length: c.columnCount }, (_, i) => i);
  const header = [...columns.map((i) => c.headers[i] ?? columnLabel(c.headers, i)), ...kinds.map(([k]) => `catalogpilot_${k}`)];
  const table = [header, ...approved.map((i) => [...columns.map((n) => i.row.cells[n] ?? ""), ...kinds.map(([k]) => i.decision.drafts[k]?.trim() ?? "")])];
  const protectedCells: string[] = [];
  const safe = table.map((cells, r) => cells.map((v, n) => {
    const out = safeCell(v);
    if (out !== v) protectedCells.push(`${r ? `Row ${approved[r - 1]!.row.number}` : "Header"}, ${header[n]}`);
    return out;
  }));
  const csv = "\uFEFF" + Papa.unparse(safe, { delimiter: c.delimiter, quotes: true, newline: "\r\n" });
  return { csv, protectedCells, count: approved.length };
}

export function buildReport(c: Catalogue, mapping: Mapping, items: Item[], findings: Finding[], duplicates: DuplicateGroup[]): string {
  const count = (s: Item["status"]) => items.filter((i) => i.status === s).length;
  const fields = items.flatMap((i) => CONTENT.filter(([k]) => i.decision.drafts[k]?.trim()).map(() => i.status));
  const missing = findings.filter((f) => f.group === "missing").map((f) => `- ${f.title}: ${f.items.length}`);
  const matched = FIELDS.filter((f) => mapping[f.key] !== undefined).map((f) => f.label).join(", ");
  return [
    "CatalogPilot validation report",
    `Total products processed: ${items.length}`,
    `Approved: ${count("approved")}`, `Rejected: ${count("rejected")}`, `Not decided: ${count("pending")}`,
    `Products with warnings or critical issues: ${items.filter((i) => i.warnings.length || i.critical.length).length}`,
    `Content fields filled: ${fields.length} (${fields.filter((s) => s === "approved").length} approved)`,
    "", "Missing information:",
    ...(missing.length ? missing : [`None found in matched columns (${matched}). Unmatched columns were not checked.`]),
    "", "Duplicate candidates:", ...duplicates.map((d) => `- rows ${d.rows.join(", ")}: ${d.reasons.join("; ")}`),
    "", "Outstanding issues (including ones accepted on approval):",
    ...items.filter((i) => i.critical.length || i.warnings.length)
      .map((i) => `- Row ${i.row.number} [${i.status}]: ${[...i.critical, ...i.warnings].join(" | ")}`),
    "", "Cells given a leading apostrophe to block spreadsheet formulas:",
    ...buildExport(c, items).protectedCells.map((p) => `- ${p}`),
  ].join("\n");
}
