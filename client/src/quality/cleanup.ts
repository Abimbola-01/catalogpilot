import { FIELDS, type Mapping } from "../csv/mapping";
import { columnLabel, type Catalogue } from "../csv/parse";
import { canonicalCurrency, tidy } from "./text";

export interface Change {
  /** "row:column" */
  id: string;
  row: number;
  column: number;
  columnName: string;
  /** The value in the uploaded file. */
  original: string;
  value: string;
  reasons: string[];
}
export type Approvals = Record<string, Change>;

/** Returns a copy with the approved values. The uploaded catalogue is never touched. */
export function applyChanges(catalogue: Catalogue, approvals: Approvals): Catalogue {
  const byRow = new Map<number, Change[]>();
  for (const change of Object.values(approvals)) byRow.set(change.row, [...(byRow.get(change.row) ?? []), change]);
  if (byRow.size === 0) return catalogue;
  return {
    ...catalogue,
    rows: catalogue.rows.map((row) => {
      const changes = byRow.get(row.number);
      if (!changes) return row;
      const cells = [...row.cells];
      for (const c of changes) cells[c.column] = c.value;
      return { ...row, cells };
    }),
  };
}

/** The most used spelling among values that differ only in capitals. A tie gives no answer. */
function majoritySpellings(values: string[]): Map<string, string> {
  const counts = new Map<string, Map<string, number>>();
  for (const value of values) {
    if (!value) continue;
    const key = value.toLowerCase();
    const spellings = counts.get(key) ?? new Map<string, number>();
    spellings.set(value, (spellings.get(value) ?? 0) + 1);
    counts.set(key, spellings);
  }
  const result = new Map<string, string>();
  for (const [key, spellings] of counts) {
    const [first, second] = [...spellings].sort((a, b) => b[1] - a[1]);
    if (second && first![1] > second[1]) result.set(key, first![0]);
  }
  return result;
}

/** Suggestions for the current values. Nothing is applied here. */
export function suggestChanges(current: Catalogue, mapping: Mapping, approvals: Approvals = {}): Change[] {
  const changes: Change[] = [];
  const columns = Array.from({ length: current.columnCount }, (_, i) => i);
  const spellings = new Map(
    (["brand", "category"] as const).flatMap((key) => {
      const column = mapping[key];
      if (column === undefined) return [];
      return [[column, majoritySpellings(current.rows.map((r) => tidy(r.cells[column] ?? "")))] as const];
    }),
  );
  const names = columns.map((i) => columnLabel(current.headers, i));

  for (const row of current.rows) {
    for (const column of columns) {
      const before = row.cells[column] ?? "";
      if (!before) continue;
      const fields = FIELDS.filter((f) => mapping[f.key] === column).map((f) => f.key);
      const reasons: string[] = [];

      let value = tidy(before, fields.includes("description"));
      if (value !== before) reasons.push("Remove extra or hidden spaces");

      const usual = spellings.get(column)?.get(value.toLowerCase());
      if (usual !== undefined && usual !== value) {
        value = usual;
        reasons.push("Match the capitals used most often in this column");
      }
      const code = fields.includes("currency") ? canonicalCurrency(value) : undefined;
      if (code && code !== value) {
        value = code;
        reasons.push(`Write the currency as ${code}`);
      }

      if (reasons.length === 0) continue;
      const id = `${row.number}:${column}`;
      changes.push({
        id, row: row.number, column, columnName: names[column]!,
        original: approvals[id]?.original ?? before, value, reasons,
      });
    }
  }
  return changes;
}
