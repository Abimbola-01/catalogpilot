import type { ParsedCsv } from "../csv/parseCsv";
import type { FieldId } from "../mapping/types";
import { parsePrice } from "../validation/parsePrice";
import type { DuplicateConfidence, DuplicateGroup, DuplicateReportResponse, DuplicateRow } from "./types";

export const MAX_GROUPS_RETURNED = 100;
const MAX_ROWS_PER_GROUP = 10;
const MAX_VALUE_LENGTH = 80;
/** Tokens used by more rows than this are too common to find duplicates with ("phone", "new"). */
const MAX_TOKEN_POSTINGS = 100;
/** Identical-title or same-SKU sets larger than this are compared against their first row only. */
const MAX_FULL_PAIRING = 40;
const MAX_CANDIDATE_PAIRS = 400_000;

const DISPLAY_FIELDS: FieldId[] = ["sku", "productName", "brand", "model", "storage", "condition", "price", "stock"];
/** If both rows have a value here and it differs, they are different products. */
const HARD_CONFLICT_FIELDS: FieldId[] = ["brand", "model", "storage"];

const RANK: Record<DuplicateConfidence, number> = { exact: 3, likely: 2, possible: 1 };
const TIER_BY_RANK: DuplicateConfidence[] = ["possible", "likely", "exact"];

const UNIT_JOIN = /(\d)\s+(gb|tb|mb|mah|w|inch|in)\b/g;

/** Lowercased words and numbers, with "128 GB" joined to "128gb" so spacing does not matter. */
function tokenize(name: string): string[] {
  return name
    .toLowerCase()
    .replace(UNIT_JOIN, "$1$2")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

const normalizeValue = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const shorten = (value: string) => (value.length > MAX_VALUE_LENGTH ? `${value.slice(0, MAX_VALUE_LENGTH)}…` : value);
const clean = (value: string) => value.trim().replace(/\s+/g, " ");

interface Item {
  rowNumber: number;
  cells: string[];
  nameKey: string;
  tokens: Set<string>;
  digitTokens: Set<string>;
  sku: string;
}

interface Edge {
  a: number;
  b: number;
  rank: number;
  reasons: string[];
  notes: string[];
}

const isSubset = (small: Set<string>, big: Set<string>) => [...small].every((token) => big.has(token));

/**
 * Finds rows that might be the same product and groups them for a person to review.
 * Reports only: nothing is merged, deleted or corrected, and no row is called "the right one".
 * Rows with shifted cells or no product name are skipped.
 */
export function findDuplicateCandidates(
  doc: ParsedCsv,
  mapping: (FieldId | null)[],
  options: { maxGroups?: number; maxRowsPerGroup?: number } = {},
): DuplicateReportResponse {
  const maxGroups = options.maxGroups ?? MAX_GROUPS_RETURNED;
  const maxRowsPerGroup = options.maxRowsPerGroup ?? MAX_ROWS_PER_GROUP;
  const column = (field: FieldId) => mapping.indexOf(field);
  const nameCol = column("productName");
  const skuCol = column("sku");
  const priceCol = column("price");
  const cell = (item: Item, field: FieldId) => {
    const index = column(field);
    return index === -1 ? "" : clean(item.cells[index]);
  };

  const aligned = doc.rows.filter((row) => row.cells.length === doc.headers.length);
  const items: Item[] = [];
  for (const { rowNumber, cells } of aligned) {
    const tokens = tokenize(cells[nameCol]);
    if (tokens.length === 0) continue;
    items.push({
      rowNumber,
      cells,
      nameKey: tokens.join(" "),
      tokens: new Set(tokens),
      digitTokens: new Set(tokens.filter((token) => /\d/.test(token))),
      sku: skuCol === -1 ? "" : cells[skuCol].trim().toLowerCase(),
    });
  }

  const comparedFields = HARD_CONFLICT_FIELDS.concat("condition", "price").filter((field) => column(field) !== -1);
  const n = items.length;

  // 1. Candidate pairs (cheap to find; judged strictly afterwards)
  const candidates = new Set<number>();
  let incomplete = false;
  const addPair = (i: number, j: number) => {
    if (i === j) return;
    candidates.add(i < j ? i * n + j : j * n + i);
  };
  const pairWithin = (members: number[]) => {
    if (members.length <= MAX_FULL_PAIRING) {
      for (let x = 0; x < members.length; x++) for (let y = x + 1; y < members.length; y++) addPair(members[x], members[y]);
    } else {
      for (let x = 1; x < members.length; x++) addPair(members[0], members[x]);
    }
  };

  const byName = new Map<string, number[]>();
  const bySku = new Map<string, number[]>();
  const byToken = new Map<string, number[]>();
  items.forEach((item, index) => {
    byName.set(item.nameKey, [...(byName.get(item.nameKey) ?? []), index]);
    if (item.sku !== "") bySku.set(item.sku, [...(bySku.get(item.sku) ?? []), index]);
    for (const token of item.tokens) byToken.set(token, [...(byToken.get(token) ?? []), index]);
  });
  for (const members of byName.values()) if (members.length > 1) pairWithin(members);
  for (const members of bySku.values()) if (members.length > 1) pairWithin(members);

  const sharedTokens = new Map<number, number>();
  outer: for (const members of byToken.values()) {
    if (members.length < 2 || members.length > MAX_TOKEN_POSTINGS) continue;
    for (let x = 0; x < members.length; x++) {
      for (let y = x + 1; y < members.length; y++) {
        const key = members[x] * n + members[y]; // members are in ascending order
        sharedTokens.set(key, (sharedTokens.get(key) ?? 0) + 1);
        if (sharedTokens.size > MAX_CANDIDATE_PAIRS) {
          incomplete = true;
          break outer;
        }
      }
    }
  }
  for (const [key, count] of sharedTokens) if (count >= 2) candidates.add(key);

  // 2. Judge each candidate pair
  const edges: Edge[] = [];
  for (const key of candidates) {
    const a = Math.floor(key / n);
    const b = key % n;
    const edge = judge(items[a], items[b], a, b);
    if (edge) edges.push(edge);
  }

  function judge(x: Item, y: Item, a: number, b: number): Edge | null {
    const skuSame = x.sku !== "" && x.sku === y.sku;
    const nameSame = x.nameKey === y.nameKey;

    for (const field of HARD_CONFLICT_FIELDS) {
      const vx = normalizeValue(cell(x, field));
      const vy = normalizeValue(cell(y, field));
      if (vx !== "" && vy !== "" && vx !== vy && !skuSame) return null; // different products
    }

    const digitsEqual = x.digitTokens.size === y.digitTokens.size && isSubset(x.digitTokens, y.digitTokens);
    const digitsCompatible = isSubset(x.digitTokens, y.digitTokens) || isSubset(y.digitTokens, x.digitTokens);
    if (!skuSame && !nameSame && !digitsCompatible) return null; // e.g. iPhone 12 vs iPhone 13

    const shared = [...x.tokens].filter((token) => y.tokens.has(token)).length;
    const jaccard = shared / (x.tokens.size + y.tokens.size - shared);

    let rank: number;
    const reasons: string[] = [];
    if (nameSame) {
      rank = RANK.exact;
      reasons.push("Same title");
      if (skuSame) reasons.push("Same SKU");
    } else if (skuSame) {
      rank = RANK.likely;
      reasons.push("Same SKU");
    } else if (jaccard >= 0.8 && digitsEqual) {
      rank = RANK.likely;
      reasons.push("Very similar titles");
    } else if (jaccard >= 0.6) {
      rank = RANK.possible;
      reasons.push("Similar titles");
    } else {
      return null;
    }

    const notes: string[] = [];
    const conditionX = cell(x, "condition");
    const conditionY = cell(y, "condition");
    if (conditionX !== "" && conditionY !== "" && normalizeValue(conditionX) !== normalizeValue(conditionY)) {
      notes.push(`Conditions differ: \u201C${shorten(conditionX)}\u201D and \u201C${shorten(conditionY)}\u201D`);
      if (!skuSame) rank = Math.min(rank, RANK.possible);
    }
    if (priceCol !== -1) {
      const px = x.cells[priceCol].trim();
      const py = y.cells[priceCol].trim();
      const ax = px === "" ? null : parsePrice(px);
      const ay = py === "" ? null : parsePrice(py);
      if (ax !== null && ay !== null && ax !== ay) notes.push(`Prices differ: ${shorten(px)} and ${shorten(py)}`);
    }
    return { a, b, rank, reasons, notes };
  }

  // 3. Group connected rows (union-find); a group is only as confident as its weakest link
  const parent = items.map((_, index) => index);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (const edge of edges) parent[find(edge.a)] = find(edge.b);

  const clusters = new Map<number, { members: Set<number>; edges: Edge[] }>();
  for (const edge of edges) {
    const root = find(edge.a);
    const cluster = clusters.get(root) ?? { members: new Set<number>(), edges: [] };
    cluster.members.add(edge.a).add(edge.b);
    cluster.edges.push(edge);
    clusters.set(root, cluster);
  }

  const unique = (lists: string[][], cap: number) => [...new Set(lists.flat())].slice(0, cap);
  const allGroups = [...clusters.values()].map((cluster) => {
    const members = [...cluster.members].sort((p, q) => items[p].rowNumber - items[q].rowNumber);
    const rank = Math.min(...cluster.edges.map((edge) => edge.rank));
    const rows: DuplicateRow[] = members.slice(0, maxRowsPerGroup).map((index) => {
      const item = items[index];
      const values: Partial<Record<FieldId, string>> = {};
      for (const field of DISPLAY_FIELDS) {
        const columnIndex = column(field);
        if (columnIndex !== -1) values[field] = shorten(item.cells[columnIndex]);
      }
      return { rowNumber: item.rowNumber, values };
    });
    const group: DuplicateGroup = {
      confidence: TIER_BY_RANK[rank - 1],
      reasons: unique(cluster.edges.map((edge) => edge.reasons), 3),
      notes: unique(cluster.edges.map((edge) => edge.notes), 4),
      rows,
      totalRows: members.length,
    };
    return { group, rank, firstRow: items[members[0]].rowNumber };
  });
  allGroups.sort((p, q) => q.rank - p.rank || p.firstRow - q.firstRow);

  return {
    rowsChecked: items.length,
    rowsSkipped: doc.rows.length - items.length,
    groupCount: allGroups.length,
    rowsInGroups: allGroups.reduce((sum, entry) => sum + entry.group.totalRows, 0),
    groups: allGroups.slice(0, maxGroups).map((entry) => entry.group),
    incomplete,
    comparedFields,
  };
}
