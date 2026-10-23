import Papa from "papaparse";

/** Makes Excel and Google Sheets read the file as UTF-8, so symbols like the naira sign display correctly. */
const BOM = "\uFEFF";

/**
 * Stops a cell from being run as a formula when the file is opened in a spreadsheet.
 * Applied only to text CatalogPilot writes itself. The seller's original cells are never altered.
 */
export function neutralizeFormula(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

export function toCsvText(header: string[], rows: string[][]): string {
  return BOM + Papa.unparse({ fields: header, data: rows }, { newline: "\r\n" });
}
