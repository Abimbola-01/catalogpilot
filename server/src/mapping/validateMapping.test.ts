import { describe, expect, it } from "vitest";
import { parseMappingParam, validateMapping } from "./validateMapping";

describe("parseMappingParam", () => {
  it("parses field names and blanks", () => {
    const result = parseMappingParam("sku,productName,,price");
    expect(result).toEqual({ ok: true, value: ["sku", "productName", null, "price"] });
  });

  it("treats a single blank entry as one ignored column", () => {
    expect(parseMappingParam("")).toEqual({ ok: true, value: [null] });
  });

  it("rejects missing, non-string, unknown or oversized input", () => {
    expect(parseMappingParam(undefined).ok).toBe(false);
    expect(parseMappingParam(["a", "b"]).ok).toBe(false);
    expect(parseMappingParam("sku,notAField").ok).toBe(false);
    expect(parseMappingParam(Array(60).fill("sku").join(",")).ok).toBe(false);
  });
});

describe("validateMapping", () => {
  it("accepts a valid mapping", () => {
    expect(validateMapping(["productName", null, "price"], 3).ok).toBe(true);
  });

  it("rejects the wrong column count, duplicates and a missing product name", () => {
    expect(validateMapping(["productName"], 2).ok).toBe(false);
    expect(validateMapping(["productName", "productName"], 2).ok).toBe(false);
    expect(validateMapping(["price", null], 2).ok).toBe(false);
  });
});
