import Papa from "papaparse";

export const LIMITS = { bytes: 5 * 1024 * 1024, rows: 5000, columns: 100 };
export const DELIMITERS = [
  { value: ",", label: "Comma" },
  { value: ";", label: "Semicolon" },
  { value: "\t", label: "Tab" },
  { value: "|", label: "Pipe" },
];

export interface Row {
  /** Row number as a spreadsheet shows it (the header is row 1). */
  number: number;
  /** Cells exactly as read. Never trimmed, padded or converted. */
  cells: string[];
}
export interface Warning { message: string; row?: number; serious?: boolean }
export interface Catalogue {
  headers: string[];
  rows: Row[];
  /** Widest of the header and all rows, so extra cells stay visible. */
  columnCount: number;
  delimiter: string;
  warnings: Warning[];
}

/** A problem that stops the file being imported. The message is shown to the user. */
export class CsvError extends Error {}

export function checkFile(file: { name: string; size: number }): void {
  if (!/\.(csv|tsv)$/i.test(file.name))
    throw new CsvError("Choose a .csv or .tsv file. For an Excel file, save it as “CSV UTF-8” first.");
  if (file.size === 0) throw new CsvError("This file is empty.");
  if (file.size > LIMITS.bytes) throw new CsvError("This file is larger than 5 MB. Split it into smaller files.");
}

export function decode(buffer: ArrayBuffer): { text: string; warnings: Warning[] } {
  const bytes = new Uint8Array(buffer);
  const utf16 = bytes[0] === 0xff && bytes[1] === 0xfe ? "utf-16le"
    : bytes[0] === 0xfe && bytes[1] === 0xff ? "utf-16be" : null;
  let text: string;
  const warnings: Warning[] = [];
  if (utf16) {
    text = new TextDecoder(utf16).decode(buffer);
  } else {
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    } catch {
      text = new TextDecoder("windows-1252").decode(buffer);
      warnings.push({
        serious: true,
        message: "This file is not UTF-8, so it was read as Windows-1252. Check special characters, or save it as “CSV UTF-8” and upload again.",
      });
    }
  }
  if (text.includes("\u0000") || text.startsWith("PK\u0003\u0004"))
    throw new CsvError("This is not a text CSV file. It may be an Excel file that was renamed.");
  return { text, warnings };
}

const isBlank = (cells: string[]) => cells.every((c) => c.trim() === "");

export function parseCsv(text: string, delimiter = ""): Catalogue {
  const result = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), {
    delimiter,
    delimitersToGuess: DELIMITERS.map((d) => d.value),
    // Stop early on huge files: header + limit + enough to notice there is more.
    preview: LIMITS.rows + 3,
  });
  const records = result.data;
  // A final line break produces one empty record. It is not a row.
  const last = records.at(-1);
  if (last && last.length === 1 && last[0] === "") records.pop();

  const [headers, ...body] = records;
  if (!headers) throw new CsvError("This file is empty.");
  if (isBlank(headers)) throw new CsvError("The first row has no column names. Add a header row and upload again.");

  const rows: Row[] = [];
  let blank = 0;
  body.forEach((cells, i) => {
    if (isBlank(cells)) blank++;
    else rows.push({ number: i + 2, cells });
  });
  if (rows.length > LIMITS.rows || result.meta.truncated)
    throw new CsvError("This file has more than 5,000 rows. Split it into smaller files.");
  if (rows.length === 0) throw new CsvError("This file has column names but no product rows.");

  const columnCount = rows.reduce((max, r) => Math.max(max, r.cells.length), headers.length);
  if (columnCount > LIMITS.columns) throw new CsvError("This file has more than 100 columns.");

  const warnings: Warning[] = [];
  for (const error of result.errors) {
    if (error.type !== "Quotes") continue;
    warnings.push({
      serious: true,
      row: error.row === undefined ? undefined : error.row + 1,
      message: "A quotation mark is broken or never closed. Rows may have been joined together. Fix the file and upload again.",
    });
  }
  headers.forEach((name, i) => {
    if (name.trim() === "") warnings.push({ message: `Column ${i + 1} has no name.` });
    else if (headers.indexOf(name) !== i)
      warnings.push({ message: `Columns ${headers.indexOf(name) + 1} and ${i + 1} are both named “${name}”.` });
  });
  if (headers.length === 1)
    warnings.push({ message: "Only one column was found. If there should be more, choose the separator yourself." });
  if (blank) warnings.push({ message: `${blank} blank row(s) are not shown.` });
  for (const row of rows) {
    if (row.cells.length !== headers.length)
      warnings.push({
        row: row.number,
        message: `Has ${row.cells.length} cells but there are ${headers.length} columns.`,
      });
  }

  return { headers, rows, columnCount, delimiter: result.meta.delimiter, warnings };
}

export async function readCatalogue(file: File, delimiter = ""): Promise<Catalogue> {
  checkFile(file);
  const { text, warnings } = decode(await file.arrayBuffer());
  const catalogue = parseCsv(text, delimiter);
  return { ...catalogue, warnings: [...warnings, ...catalogue.warnings] };
}

export function columnLabel(headers: string[], index: number): string {
  if (index >= headers.length) return `Extra column ${index + 1}`;
  const name = headers[index]?.trim();
  if (!name) return `Column ${index + 1} (no name)`;
  const repeated = headers.indexOf(headers[index]!) !== headers.lastIndexOf(headers[index]!);
  return repeated ? `${name} (column ${index + 1})` : name;
}
