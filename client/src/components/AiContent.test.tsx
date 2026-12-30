// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { productFacts } from "../ai/facts";
import { parseCsv } from "../csv/parse";
import { AiContent } from "./AiContent";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const catalogue = parseCsv("name,sku,price,description,customer\nPhone,S1,100,Call 08031234567 today,Ada");
const mapping = { name: 0, sku: 1, price: 2, description: 3 };

test("sends only what is needed", () => {
  const { facts, redacted } = productFacts(catalogue.rows[0]!, mapping, ["title"]);
  expect(facts).toEqual({ name: "Phone", description: "Call  today" });
  expect(redacted).toBe(true);
  expect(productFacts(catalogue.rows[0]!, mapping, ["whatsapp"]).facts.price).toBe("100");
});

test("generates, compares, survives a bad reply and leaves the data alone", async () => {
  const before = JSON.stringify(catalogue);
  const good = { status: "needs_review", original: { name: "Phone" }, warnings: [], provider: "mock",
    suggestions: [{ kind: "title", text: "Phone 5G", problems: ["Unsupported feature claim: “5g”."], notes: [] }] };
  let bad = false;
  vi.stubGlobal("fetch", vi.fn(async (url: string) =>
    Response.json(url.endsWith("status") ? { configured: true, provider: "mock" } : bad ? { nonsense: true } : good)));
  render(<AiContent catalogue={catalogue} mapping={mapping} />);
  await screen.findByText(/Practice mode/);
  fireEvent.click(screen.getByLabelText("Generate row 2"));
  expect(await screen.findByText("Phone 5G")).toBeTruthy();
  expect(screen.getByText("Do not use as written:")).toBeTruthy();
  bad = true;
  fireEvent.click(screen.getByLabelText("Regenerate row 2"));
  expect((await screen.findByRole("alert")).textContent).toContain("unexpected reply");
  expect(screen.getByText("Phone 5G")).toBeTruthy();
  expect(JSON.stringify(catalogue)).toBe(before);
});
