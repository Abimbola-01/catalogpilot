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

test("warns about a column used twice", () => {
  expect(messages({ name: 0, brand: 0 }).join(" ")).toContain("Product name and Brand");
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
