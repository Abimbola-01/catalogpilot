import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCsvPreview } from "../csv/parseCsv";
import { FIELD_ORDER, FIELD_RULES, getFieldDefinitions } from "./fields";
import { normalizeHeader, suggestMapping } from "./suggestMapping";
import type { FieldId } from "./types";

const fieldFor = (headers: string[]) => suggestMapping(headers).map((s) => s.fieldId);

describe("normalizeHeader", () => {
  it("drops bracketed text, case, spaces and punctuation", () => {
    expect(normalizeHeader("Price (NGN)")).toBe("price");
    expect(normalizeHeader("  Product_Name ")).toBe("productname");
    expect(normalizeHeader("SKU #")).toBe("sku");
  });
});

describe("field rules", () => {
  it("defines every field in the display order exactly once", () => {
    expect(new Set(FIELD_ORDER).size).toBe(FIELD_ORDER.length);
    expect(Object.keys(FIELD_RULES).sort()).toEqual([...FIELD_ORDER].sort());
  });

  it("requires only the product name and exposes no matching rules", () => {
    const defs = getFieldDefinitions();
    expect(defs.filter((d) => d.required).map((d) => d.id)).toEqual(["productName"]);
    expect(Object.keys(defs[0]).sort()).toEqual(["help", "id", "label", "required"]);
  });
});

describe("suggestMapping", () => {
  it("maps every column of the sample file with high confidence", () => {
    const csv = readFileSync(join(__dirname, "../../../sample-data/messy-gadgets.csv"), "utf8");
    const { headers } = parseCsvPreview(csv);
    const result = suggestMapping(headers);
    expect(result.map((s) => s.fieldId)).toEqual([
      "sku",
      "productName",
      "brand",
      "category",
      "price",
      "storage",
      "condition",
      "warranty",
      "stock",
      "description",
    ]);
    expect(result.every((s) => s.confidence === "high")).toBe(true);
  });

  it("never suggests a cost, wholesale or discount column as the selling price", () => {
    for (const header of ["Cost Price", "Wholesale Price", "Purchase Price", "Discount Price", "Supplier Price"]) {
      expect(fieldFor([header])).toEqual([null]);
    }
  });

  it("prefers the real selling price when a cost column is also present", () => {
    expect(fieldFor(["Cost Price", "Selling Price"])).toEqual([null, "price"]);
  });

  it("does not turn 'Brand Name' into the product name", () => {
    const [brand] = suggestMapping(["Brand Name"]);
    expect(brand.fieldId).toBe("brand");
    expect(brand.confidence).toBe("medium");
  });

  it("does not guess from generic words inside longer headers", () => {
    expect(fieldFor(["Product Brand", "Item Colour", "Image URL"])).toEqual(["brand", null, null]);
  });

  it("suggests each field for only one column (first one wins)", () => {
    const result = suggestMapping(["Price", "Price (NGN)"]);
    expect(result.map((s) => s.fieldId)).toEqual(["price", null]);
  });

  it("leaves empty headers unmapped", () => {
    expect(fieldFor(["", "   ", "Name"])).toEqual([null, null, "productName"]);
  });

  it("matches common alternative spellings", () => {
    const map: Record<string, FieldId> = {
      Title: "productName",
      "Product Code": "sku",
      Manufacturer: "brand",
      "Model Number": "model",
      Department: "category",
      "Sale Price": "price",
      Capacity: "storage",
      "Item Condition": "condition",
      "Warranty Period": "warranty",
      Qty: "stock",
      "Product Description": "description",
    };
    for (const [header, expected] of Object.entries(map)) {
      expect(fieldFor([header])[0], header).toBe(expected);
    }
  });

  it("gives partial matches medium confidence and exact matches high", () => {
    const [exact, partial] = suggestMapping(["Warranty", "Warranty Info"]);
    expect(exact.confidence).toBe("high");
    expect(partial.fieldId).toBeNull(); // warranty already taken by the exact match
    expect(suggestMapping(["Phone Storage"])[0].confidence).toBe("medium");
  });

  it("preserves the original header text", () => {
    expect(suggestMapping(["  Price (NGN) "])[0].header).toBe("  Price (NGN) ");
  });

  it("gives the expected, safe suggestions for the mapping-test sample file", () => {
    const csv = readFileSync(join(__dirname, "../../../sample-data/mapping-test.csv"), "utf8");
    const result = suggestMapping(parseCsvPreview(csv).headers);
    expect(result.map((s) => [s.fieldId, s.confidence])).toEqual([
      ["productName", "high"],
      ["brand", "medium"],
      [null, "none"],
      ["price", "high"],
      ["storage", "medium"],
      [null, "none"],
    ]);
  });
});
