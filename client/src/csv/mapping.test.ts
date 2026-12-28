import { expect, test } from "vitest";
import { validateMapping } from "./mapping";
import { parseCsv } from "./parse";

const catalogue = parseCsv('title,cost,link\nPhone,"₦250,000",https://x.ng/p\n,call us,x.ng\nTV,,');
const messages = (m: Parameters<typeof validateMapping>[1]) => validateMapping(catalogue, m).map((i) => i.message);

test("requires a product name column", () => {
  expect(validateMapping(catalogue, {})[0]).toMatchObject({ level: "error", message: expect.stringContaining("product name") });
});

test("rejects a column that does not exist", () => {
  expect(validateMapping(catalogue, { name: 9 }).some((i) => i.level === "error")).toBe(true);
});

test("reports missing and unusual values with row numbers", () => {
  const issues = validateMapping(catalogue, { name: 0, price: 1, url: 2 });
  expect(issues.every((i) => i.level === "warning")).toBe(true);
  expect(issues.find((i) => i.message.startsWith("Product name is empty"))!.rows).toEqual([3]);
  expect(issues.find((i) => i.message.startsWith("Price is not"))!.rows).toEqual([3]);
  expect(issues.find((i) => i.message.startsWith("Price is empty"))!.rows).toEqual([4]);
  expect(issues.find((i) => i.message.startsWith("Product URL is not"))!.rows).toEqual([3]);
});

test("warns about a column used twice and a missing currency", () => {
  const text = messages({ name: 0, brand: 0, price: 1 }).join(" ");
  expect(text).toContain("Product name and Brand");
  expect(text).toContain("No currency");
});

test("does not change the catalogue", () => {
  const before = structuredClone(catalogue);
  validateMapping(catalogue, { name: 0, price: 1 });
  expect(catalogue).toEqual(before);
});

test("blocks completion when a quote is broken", () => {
  const broken = parseCsv('name,b\n1,"open\n2,3');
  expect(validateMapping(broken, { name: 0 }).some((i) => i.level === "error")).toBe(true);
});
