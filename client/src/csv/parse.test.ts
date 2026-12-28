import { describe, expect, test } from "vitest";
import { checkFile, columnLabel, decode, LIMITS, parseCsv } from "./parse";

const bytes = (...b: number[]) => new Uint8Array(b).buffer;
const utf8 = (s: string) => new TextEncoder().encode(s).buffer as ArrayBuffer;
const rows = (n: number) => "name\n" + Array.from({ length: n }, (_, i) => `p${i}`).join("\n");

describe("file checks", () => {
  test("accepts .csv and .tsv in any case", () => {
    expect(() => checkFile({ name: "A.CSV", size: 10 })).not.toThrow();
    expect(() => checkFile({ name: "a.tsv", size: 10 })).not.toThrow();
  });
  test.each(["a.xlsx", "a.pdf", "a.csv.exe", "csv"])("rejects %s", (name) => {
    expect(() => checkFile({ name, size: 10 })).toThrow(".csv");
  });
  test("rejects empty and oversized files", () => {
    expect(() => checkFile({ name: "a.csv", size: 0 })).toThrow("empty");
    expect(() => checkFile({ name: "a.csv", size: LIMITS.bytes + 1 })).toThrow("5 MB");
  });
  test("rejects a renamed binary file", () => {
    expect(() => decode(bytes(0x50, 0x4b, 3, 4, 0, 0))).toThrow("not a text CSV");
  });
  test("warns when the file is not UTF-8", () => {
    const out = decode(bytes(0x43, 0x61, 0x66, 0xe9));
    expect(out.text).toBe("Café");
    expect(out.warnings).toHaveLength(1);
  });
});

describe("parsing", () => {
  test("keeps original values, quotes, commas and line breaks", () => {
    const c = parseCsv('name,description,price\n  Phone ,"6.5"" screen, 128GB\nDual SIM",007\nTV,55" panel,\n');
    expect(c.rows[0]!.cells).toEqual(["  Phone ", '6.5" screen, 128GB\nDual SIM', "007"]);
    expect(c.rows[1]!.cells).toEqual(["TV", '55" panel', ""]);
    expect(c.warnings).toEqual([]);
  });
  test("keeps Unicode and removes a byte order mark from the first header", () => {
    const c = parseCsv(decode(utf8("\uFEFFname,price\nỌ̀pá fan 🔌,₦25,000")).text);
    expect(c.headers[0]).toBe("name");
    expect(c.rows[0]!.cells[0]).toBe("Ọ̀pá fan 🔌");
  });
  test.each([";", "\t", "|"])("detects the separator %j", (d) => {
    const c = parseCsv(`name${d}price\nA${d}1\nB${d}2`);
    expect(c.delimiter).toBe(d);
    expect(c.headers).toEqual(["name", "price"]);
  });
  test("allows the separator to be chosen", () => {
    expect(parseCsv("a;b\n1;2", ",").headers).toEqual(["a;b"]);
  });
  test.each(["", "\n\n", ",,\nA,B,C"])("rejects empty or headerless input %j", (text) => {
    expect(() => parseCsv(text)).toThrow();
  });
  test("rejects a header with no rows", () => {
    expect(() => parseCsv("name,price\n")).toThrow("no product rows");
  });
  test("reports unnamed and duplicate headers without renaming them", () => {
    const c = parseCsv("price,,price\n1,2,3");
    expect(c.headers).toEqual(["price", "", "price"]);
    expect(c.warnings.map((w) => w.message).join(" ")).toMatch(/Column 2 has no name.*Columns 1 and 3/);
    expect(columnLabel(c.headers, 2)).toBe("price (column 3)");
  });
  test("keeps short and long rows and numbers them like a spreadsheet", () => {
    const c = parseCsv("a,b\n1\n\n1,2,3");
    expect(c.rows.map((r) => [r.number, r.cells])).toEqual([[2, ["1"]], [4, ["1", "2", "3"]]]);
    expect(c.columnCount).toBe(3);
    expect(c.warnings.map((w) => w.row)).toEqual([undefined, 2, 4]);
  });
  test("flags an unclosed quote as serious", () => {
    const c = parseCsv('a,b\n1,"open\n2,3');
    expect(c.warnings.some((w) => w.serious && w.row === 2)).toBe(true);
  });
  test("enforces the row limit at the boundary", () => {
    expect(parseCsv(rows(LIMITS.rows)).rows).toHaveLength(LIMITS.rows);
    expect(parseCsv(rows(LIMITS.rows) + "\n").rows).toHaveLength(LIMITS.rows);
    expect(() => parseCsv(rows(LIMITS.rows + 1))).toThrow("5,000");
    expect(() => parseCsv(rows(20000))).toThrow("5,000");
    expect(() => parseCsv("name\n" + "\n".repeat(LIMITS.rows + 10) + "late")).toThrow("5,000");
  });
  test("enforces the column limit", () => {
    const line = Array(LIMITS.columns + 1).fill("x").join(",");
    expect(() => parseCsv(`${line}\n${line}`)).toThrow("100 columns");
  });
});
