import { FIELDS, type FieldKey, type Mapping } from "../csv/mapping";
import { columnLabel, type Catalogue, type Row } from "../csv/parse";
import { isMissing } from "./analyse";
import { clean } from "./text";

export interface DuplicateGroup {
  kind: "exact" | "possible";
  rows: number[];
  reasons: string[];
  /** Columns whose values differ inside the group, to help decide. */
  differs: string[];
}

// "+" is kept: "S24" and "S24+" are different products.
const loose = (value: string) => clean(value.normalize("NFKC")).toLowerCase();
const compact = (value: string) => loose(value).replace(/[\s\-_./]/g, "");

const RULES: { reason: string; fields: FieldKey[]; key: (v: string) => string }[] = [
  { reason: "Same SKU", fields: ["sku"], key: compact },
  { reason: "Same product name", fields: ["name"], key: loose },
  { reason: "Same brand and model", fields: ["brand", "model"], key: compact },
];

/** Finds candidates only. Nothing is merged or removed. */
export function findDuplicates(catalogue: Catalogue, mapping: Mapping): DuplicateGroup[] {
  const columns = Array.from({ length: catalogue.columnCount }, (_, i) => i);
  const collect = (keyOf: (row: Row) => string | undefined) => {
    const groups = new Map<string, Row[]>();
    for (const row of catalogue.rows) {
      const key = keyOf(row);
      if (key === undefined) continue;
      const group = groups.get(key);
      if (group) group.push(row);
      else groups.set(key, [row]);
    }
    return [...groups.values()].filter((g) => g.length > 1);
  };

  const found = new Map<string, { kind: DuplicateGroup["kind"]; rows: Row[]; reasons: string[] }>();
  for (const rows of collect((r) => JSON.stringify(columns.map((i) => r.cells[i] ?? ""))))
    found.set(rows.map((r) => r.number).join(), { kind: "exact", rows, reasons: ["Every cell is identical"] });

  for (const rule of RULES) {
    if (rule.fields.some((f) => mapping[f] === undefined)) continue;
    const groups = collect((row) => {
      const parts = rule.fields.map((f) => {
        const value = row.cells[mapping[f]!] ?? "";
        return isMissing(f, value) ? "" : rule.key(value);
      });
      return parts.every(Boolean) ? JSON.stringify(parts) : undefined;
    });
    for (const rows of groups) {
      const id = rows.map((r) => r.number).join();
      const existing = found.get(id);
      if (!existing) found.set(id, { kind: "possible", rows, reasons: [rule.reason] });
      else if (existing.kind === "possible") existing.reasons.push(rule.reason);
    }
  }

  const label = (i: number) => FIELDS.find((f) => mapping[f.key] === i)?.label ?? columnLabel(catalogue.headers, i);
  return [...found.values()].map(({ kind, rows, reasons }) => ({
    kind,
    reasons,
    rows: rows.map((r) => r.number),
    differs: columns.filter((i) => new Set(rows.map((r) => r.cells[i] ?? "")).size > 1).map(label),
  }));
}
