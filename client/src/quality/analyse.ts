import { FIELDS, type FieldKey, type Mapping } from "../csv/mapping";
import { columnLabel, type Catalogue } from "../csv/parse";
import { canonicalCurrency, clean, currencyInPrice, parsePrice, tidy } from "./text";

export const SHORT_DESCRIPTION = 30;

export type Group = "missing" | "quality";
export interface Finding {
  /** Stable identifier of the rule that raised it. */
  code: string;
  group: Group;
  title: string;
  /** Why it was flagged, in plain words. */
  why: string;
  items: { row: number; value: string }[];
}

export interface FieldSummary { key: FieldKey; label: string; mapped: boolean; required: boolean; missing: number }

const PLACEHOLDER = /^(n\/?a|nil|null|none|tbd|tba|-+|\?+|\.+|x+)$/i;
const SHEET_ERROR = /^#(n\/a|ref!|value!|div\/0!|name\?|num!|null!)/i;
const BROKEN_TEXT = /\uFFFD|â€|Ã[\u0080-\u00BF]/;
const MARKUP = /<\/?[a-z][^>]*>|&(amp|nbsp|quot|lt|gt|#\d+);/i;
const SCIENTIFIC = /^\d+(\.\d+)?e\+\d+$/i;

/** "None" and similar are real answers for warranty, so they are not treated as gaps there. */
export function isMissing(field: FieldKey, value: string): boolean {
  const v = value.trim();
  if (v === "") return true;
  if (field === "warranty" && /^(none|nil)$/i.test(v)) return false;
  return PLACEHOLDER.test(v);
}

function isWebAddress(value: string): boolean {
  if (/\s/.test(value.trim())) return false;
  try {
    const url = new URL(value.trim());
    return ["http:", "https:"].includes(url.protocol) && url.hostname.includes(".");
  } catch {
    return false;
  }
}

/** Reports problems. It never changes the catalogue. */
export function analyse(catalogue: Catalogue, mapping: Mapping, required: ReadonlySet<FieldKey>) {
  const findings = new Map<string, Finding>();
  const add = (code: string, group: Group, title: string, why: string, row: number, value: string) => {
    let f = findings.get(code);
    if (!f) findings.set(code, (f = { code, group, title, why, items: [] }));
    f.items.push({ row, value });
  };
  const notes: string[] = [];
  const fields: FieldSummary[] = FIELDS.map((f) => ({
    key: f.key, label: f.label, mapped: mapping[f.key] !== undefined,
    required: f.key === "name" || required.has(f.key), missing: 0,
  }));

  for (const f of fields) {
    if (f.required && !f.mapped) notes.push(`${f.label} is required, but no column is matched to it.`);
    if (mapping[f.key] === undefined) continue;
    for (const row of catalogue.rows) {
      const value = row.cells[mapping[f.key]!] ?? "";
      if (!isMissing(f.key, value)) continue;
      f.missing++;
      add(`missing-${f.key}`, "missing", `${f.label} is missing${f.required ? " (required)" : ""}`,
        "The cell is empty or holds a placeholder such as N/A, TBD or a dash.", row.number, value);
    }
  }

  const currencies = new Map<string, Set<string>>();
  const seeCurrency = (raw: string) => {
    const code = canonicalCurrency(raw);
    if (code) currencies.set(code, (currencies.get(code) ?? new Set()).add(raw.trim()));
    return code;
  };
  const columns = Array.from({ length: catalogue.columnCount }, (_, i) => i);
  const fieldOf = (column: number) => FIELDS.filter((f) => mapping[f.key] === column).map((f) => f.key);
  const columnFields = columns.map(fieldOf);

  for (const row of catalogue.rows) {
    if (row.cells.length !== catalogue.headers.length)
      add("cell-count", "quality", "Wrong number of cells",
        "The row does not line up with the header row, so values may be in the wrong columns.",
        row.number, `${row.cells.length} cells, ${catalogue.headers.length} columns`);

    for (const i of columns) {
      const value = row.cells[i] ?? "";
      if (value === "") continue;
      const label = columnLabel(catalogue.headers, i);
      const shown = `${label}: ${value}`;
      const isDescription = columnFields[i]!.includes("description");
      if (tidy(value, isDescription) !== value)
        add("whitespace", "quality", "Unexpected spaces or hidden characters",
          "Leading, trailing, repeated or invisible spaces can break searching and matching.", row.number, shown);
      if (SHEET_ERROR.test(value.trim()))
        add("sheet-error", "quality", "Spreadsheet error text", "A formula error was saved as text.", row.number, shown);
      if (BROKEN_TEXT.test(value))
        add("broken-text", "quality", "Possibly broken characters",
          "These character patterns usually appear when a file is saved with the wrong encoding.", row.number, shown);
      if (MARKUP.test(value))
        add("markup", "quality", "Web page code in text", "HTML tags or codes would show to shoppers.", row.number, shown);
    }

    const get = (key: FieldKey) => (mapping[key] === undefined ? undefined : (row.cells[mapping[key]!] ?? ""));
    const filled = (key: FieldKey) => {
      const v = get(key);
      return v === undefined || isMissing(key, v) ? undefined : v.trim();
    };

    const name = filled("name");
    if (name && !/[\p{L}\p{N}]/u.test(name))
      add("empty-title", "quality", "Title has no letters or numbers", "It does not name a product.", row.number, name);
    if (name && name.length > 8 && /\p{Lu}/u.test(name) && !/\p{Ll}/u.test(name))
      add("all-caps", "quality", "Title is all capitals",
        "This may be intended. It is not changed for you, because product names can need capitals.", row.number, name);

    const description = filled("description");
    if (description && description.length < SHORT_DESCRIPTION)
      add("short-description", "quality", "Very short description",
        `Under ${SHORT_DESCRIPTION} characters. Add details you can confirm.`, row.number, description);

    const price = filled("price");
    if (price) {
      const amount = parsePrice(price);
      if (amount === undefined)
        add("price-format", "quality", "Price is not a plain amount",
          "Expected digits, optionally with commas, decimals and ₦, NGN, N, $ or USD. Check what was meant.", row.number, price);
      else if (amount <= 0)
        add("price-zero", "quality", "Price is zero or negative", "A selling price is normally above zero.", row.number, price);
    }
    const scientific = [price, filled("sku")].find((v) => v !== undefined && SCIENTIFIC.test(v));
    if (scientific)
      add("scientific", "quality", "Number in scientific notation",
        "Spreadsheet apps can turn long numbers into this form and lose digits.", row.number, scientific);

    const currency = filled("currency");
    const columnCode = currency ? seeCurrency(currency) : undefined;
    if (currency && !columnCode)
      add("currency-unknown", "quality", "Currency not recognised",
        "Recognised: NGN, ₦, N, Naira, USD, GBP, EUR. A “$” alone does not say which dollar.", row.number, currency);
    const symbol = price ? currencyInPrice(price) : undefined;
    const priceCode = symbol ? seeCurrency(symbol) : undefined;
    if (columnCode && priceCode && columnCode !== priceCode)
      add("currency-conflict", "quality", "Price and currency disagree",
        "The price is marked with a different currency from the currency column.", row.number, `${price} / ${currency}`);

    const url = filled("url");
    if (url && !isWebAddress(url))
      add("url", "quality", "Invalid product URL", "A web address must start with http:// or https:// and name a site.", row.number, url);
  }

  if (currencies.size > 1)
    notes.push(`More than one currency appears: ${[...currencies.keys()].join(", ")}. This is fine only if intended.`);
  for (const [code, spellings] of currencies)
    if (spellings.size > 1) notes.push(`${code} is written in different ways: ${[...spellings].join(", ")}.`);
  if (mapping.price !== undefined && mapping.currency === undefined)
    notes.push("No currency column is matched. No currency will be assumed.");

  if (mapping.category !== undefined) {
    // Loose comparison, only to point out names worth checking. No change is suggested from it.
    const groups = new Map<string, Set<string>>();
    for (const row of catalogue.rows) {
      const value = clean(row.cells[mapping.category] ?? "");
      if (!value) continue;
      const key = value.toLowerCase().replace(/&/g, "and").replace(/[^\p{L}\p{N}]/gu, "").replace(/s$/, "");
      if (key) groups.set(key, (groups.get(key) ?? new Set()).add(value));
    }
    for (const spellings of groups.values())
      if (spellings.size > 1) notes.push(`Category names that may mean the same thing: ${[...spellings].join(", ")}.`);
  }

  return { findings: [...findings.values()], fields, notes };
}
