import { describe, expect, test } from "vitest";
import type { FieldKey, Mapping } from "../csv/mapping";
import { parseCsv } from "../csv/parse";
import { analyse } from "./analyse";
import { applyChanges, suggestChanges, type Approvals } from "./cleanup";
import { findDuplicates } from "./duplicates";
import { parsePrice } from "./text";

const load = (csv: string) => {
  const catalogue = parseCsv(csv, ",");
  const mapping: Mapping = {};
  catalogue.headers.forEach((h, i) => (mapping[h as FieldKey] = i));
  return { catalogue, mapping };
};
const check = (csv: string, required: FieldKey[] = []) => {
  const { catalogue, mapping } = load(csv);
  return analyse(catalogue, mapping, new Set(required));
};
const rowsFor = (csv: string, code: string) =>
  check(csv).findings.find((f) => f.code === code)?.items.map((i) => i.row) ?? [];

describe("missing information", () => {
  test("separates required from optional and counts placeholders", () => {
    const r = check("name,brand,sku\nPhone,N/A,\nTV,Acme,-", ["brand"]);
    expect(r.findings.find((f) => f.code === "missing-brand")!.title).toBe("Brand is missing (required)");
    expect(r.findings.find((f) => f.code === "missing-sku")!.title).toBe("SKU is missing");
    expect(r.fields.find((f) => f.key === "sku")!.missing).toBe(2);
  });
  test("accepts None as a warranty answer", () => {
    expect(rowsFor("name,warranty\nA,None\nB,", "missing-warranty")).toEqual([3]);
  });
  test("reports a required field that has no column", () => {
    expect(check("name\nA", ["price"]).notes.join()).toContain("Price is required");
  });
});

describe("quality rules", () => {
  test("flags price problems but not merely unusual prices", () => {
    const csv = 'name,price\nA,150k\nB,0\nC,-500\nD,5\nE,"₦900,000,000"';
    expect(rowsFor(csv, "price-format")).toEqual([2]);
    expect(rowsFor(csv, "price-zero")).toEqual([3, 4]);
    expect(parsePrice("NGN 1,500.50")).toBe(1500.5);
  });
  test("checks currency spelling, conflicts and unknown values", () => {
    const csv = "name,price,currency\nA,₦500,USD\nB,500,naira\nC,500,NGN\nD,500,$";
    expect(rowsFor(csv, "currency-conflict")).toEqual([2]);
    expect(rowsFor(csv, "currency-unknown")).toEqual([5]);
    const notes = check(csv).notes.join(" ");
    expect(notes).toContain("More than one currency");
    expect(notes).toContain("NGN is written in different ways");
  });
  test("flags URLs, short descriptions, spacing and formatting", () => {
    const csv = "name,url,description\n SAMSUNG TELEVISION ,example.com,Nice\n---,https://example.com/a,<b>A long enough description of it</b>\n#REF!,,";
    expect(rowsFor(csv, "url")).toEqual([2]);
    expect(rowsFor(csv, "short-description")).toEqual([2]);
    expect(rowsFor(csv, "whitespace")).toEqual([2]);
    expect(rowsFor(csv, "all-caps")).toEqual([2]);
    expect(rowsFor(csv, "empty-title")).toEqual([]);
    expect(rowsFor(csv, "missing-name")).toEqual([3]);
    expect(rowsFor(csv, "markup")).toEqual([3]);
    expect(rowsFor(csv, "sheet-error")).toEqual([4]);
  });
  test("notes similar category names", () => {
    expect(check("name,category\nA,Phones\nB,phone\nC,TVs").notes.join()).toContain("Phones, phone");
  });
});

describe("duplicate candidates", () => {
  const find = (csv: string) => {
    const { catalogue, mapping } = load(csv);
    return findDuplicates(catalogue, mapping);
  };
  test("separates exact from possible and says what differs", () => {
    const found = find("name,sku,storage\nPhone,AB-1,64GB\nPhone,AB-1,64GB\nTablet,cd 2,64GB\nTab,CD-2,128GB");
    expect(found.map((d) => [d.kind, d.rows])).toEqual([["exact", [2, 3]], ["possible", [4, 5]]]);
    expect(found[1]!.reasons).toEqual(["Same SKU"]);
    expect(found[1]!.differs).toEqual(["Product name", "SKU", "Storage capacity"]);
  });
  test("keeps S24 and S24+ apart and ignores placeholder keys", () => {
    expect(find("name,brand,model,sku\nGalaxy S24,Samsung,S24,N/A\nGalaxy S24+,Samsung,S24+,N/A")).toEqual([]);
  });
  test("needs both brand and model", () => {
    expect(find("name,brand,model\nA,,X1\nB,,X1")).toEqual([]);
    expect(find("name,brand,model\nA,Acme,X-1\nB,acme,x1")[0]!.reasons).toEqual(["Same brand and model"]);
  });
});

describe("cleanup suggestions", () => {
  const csv = 'name,brand,category,currency,price,description\n" Phone   A ",Acme,Phones,₦," 500 ","Line one\n\nline  two "\nB,Acme,Phones,NGN,1,x\nC,ACME,phones,$,1,x';

  test("offers safe changes with the original alongside", () => {
    const { catalogue, mapping } = load(csv);
    const by = new Map(suggestChanges(catalogue, mapping).map((c) => [c.id, c]));
    expect(by.get("2:0")).toMatchObject({ original: " Phone   A ", value: "Phone A" });
    expect(by.get("2:3")!.value).toBe("NGN");
    expect(by.get("2:5")!.value).toBe("Line one\n\nline  two");
    expect(by.get("4:1")!.value).toBe("Acme");
    expect(by.get("4:2")!.value).toBe("Phones");
    expect(by.has("4:3")).toBe(false);
  });
  test("does not pick a capitalisation on a tie", () => {
    const { catalogue, mapping } = load("name,brand\nA,Acme\nB,ACME");
    expect(suggestChanges(catalogue, mapping)).toEqual([]);
  });
  test("applies only approved changes, keeps the original and can be undone", () => {
    const { catalogue, mapping } = load(csv);
    const before = structuredClone(catalogue);
    const change = suggestChanges(catalogue, mapping).find((c) => c.id === "2:0")!;
    const approvals: Approvals = { [change.id]: change };
    const current = applyChanges(catalogue, approvals);
    expect(current.rows[0]!.cells[0]).toBe("Phone A");
    expect(current.rows[0]!.cells[3]).toBe("₦");
    expect(applyChanges(catalogue, {})).toBe(catalogue);
    analyse(current, mapping, new Set());
    findDuplicates(current, mapping);
    expect(catalogue).toEqual(before);
  });
});
