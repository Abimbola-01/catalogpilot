import { describe, expect, it } from "vitest";
import { CSV_LIMITS } from "./limits";
import { CsvLimitError, parseCsvPreview } from "./parseCsv";

describe("parseCsvPreview", () => {
  it("parses a simple file and preserves cell text exactly", () => {
    const result = parseCsvPreview("Name,Price\n iPhone 13 ,\"₦585,000\"\nTecno,142500\n");
    expect(result.headers).toEqual(["Name", "Price"]);
    expect(result.rowCount).toBe(2);
    expect(result.columnCount).toBe(2);
    expect(result.delimiter).toBe(",");
    expect(result.previewRows[0]).toEqual({ rowNumber: 2, cells: [" iPhone 13 ", "₦585,000"] });
    expect(result.issues).toEqual([]);
  });

  it("strips a UTF-8 BOM from the first header", () => {
    const result = parseCsvPreview("\uFEFFName,Price\nA,1\n");
    expect(result.headers[0]).toBe("Name");
  });

  it("handles quoted commas and quoted line breaks", () => {
    const result = parseCsvPreview('Name,Note\n"Anker, Black","line1\nline2"\n');
    expect(result.rowCount).toBe(1);
    expect(result.previewRows[0].cells).toEqual(["Anker, Black", "line1\nline2"]);
  });

  it("detects a semicolon delimiter", () => {
    const result = parseCsvPreview("Name;Price\nA;1\nB;2\n");
    expect(result.delimiter).toBe(";");
    expect(result.headers).toEqual(["Name", "Price"]);
  });

  it("detects semicolons in a wider file with blank lines and CRLF line endings", () => {
    const text = "SKU;Name;Brand;Price\r\nA1;Phone One;Acme;100\r\n\r\nA2;Phone Two;Acme;200\r\n";
    const result = parseCsvPreview(text);
    expect(result.delimiter).toBe(";");
    expect(result.columnCount).toBe(4);
    expect(result.rowCount).toBe(2);
    expect(result.issues).toEqual([]);
  });

  it("skips blank rows but keeps spreadsheet row numbers", () => {
    const result = parseCsvPreview("Name,Price\nA,1\n\nB,2\n");
    expect(result.rowCount).toBe(2);
    expect(result.previewRows.map((r) => r.rowNumber)).toEqual([2, 4]);
  });

  it("flags empty and duplicate headers", () => {
    const result = parseCsvPreview("Name,,price, Price\nA,b,1,2\n");
    const codes = result.issues.map((i) => i.code);
    expect(codes).toContain("empty_header");
    expect(codes).toContain("duplicate_header");
  });

  it("flags rows with the wrong number of values", () => {
    const result = parseCsvPreview("A,B,C\n1,2,3\n1,2\n1,2,3,4\n");
    const rows = result.issues.filter((i) => i.code === "inconsistent_row_length");
    expect(rows.map((i) => i.row)).toEqual([3, 4]);
  });

  it("warns about unreadable characters", () => {
    const result = parseCsvPreview("Name,Price\nA,\uFFFD500\n");
    expect(result.issues.some((i) => i.code === "encoding_warning")).toBe(true);
  });

  it("rejects an empty file", () => {
    expect(() => parseCsvPreview("   \n\n")).toThrow(CsvLimitError);
  });

  it("rejects a header with no product rows", () => {
    try {
      parseCsvPreview("Name,Price\n");
      expect.unreachable();
    } catch (err) {
      expect((err as CsvLimitError).code).toBe("no_data_rows");
    }
  });

  it("rejects too many rows", () => {
    const text = "A\n" + Array.from({ length: CSV_LIMITS.maxRows + 1 }, (_, i) => `r${i}`).join("\n");
    try {
      parseCsvPreview(text);
      expect.unreachable();
    } catch (err) {
      expect((err as CsvLimitError).code).toBe("too_many_rows");
    }
  });

  it("rejects too many columns", () => {
    const header = Array.from({ length: CSV_LIMITS.maxColumns + 1 }, (_, i) => `c${i}`).join(",");
    expect(() => parseCsvPreview(`${header}\n1\n`)).toThrow(CsvLimitError);
  });

  it("limits preview rows and caps the issue list while counting all issues", () => {
    const rows = Array.from({ length: 300 }, () => "1,2,3,4").join("\n");
    const result = parseCsvPreview(`A,B,C\n${rows}\n`);
    expect(result.previewRows).toHaveLength(CSV_LIMITS.previewRows);
    expect(result.issues).toHaveLength(CSV_LIMITS.maxIssuesReturned);
    expect(result.totalIssueCount).toBe(300);
  });
});
