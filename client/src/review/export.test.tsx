// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Workspace } from "../components/Workspace";
import { safeCell } from "./export";

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

test("blocks formulas but keeps plain numbers", () => {
  for (const bad of ["=1+1", "+cmd", "-2+3", "@SUM(A1)", "  =1", "\tx"]) expect(safeCell(bad)).toBe(`'${bad}`);
  expect(safeCell("-5")).toBe("-5");
});

test("upload, edit, approve and export only what was approved", async () => {
  const blobs: Blob[] = [];
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ configured: false, provider: "none" })));
  URL.createObjectURL = (b: Blob | MediaSource) => { blobs.push(b as Blob); return "blob:x"; };
  URL.revokeObjectURL = () => {};
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  render(<Workspace />);
  fireEvent.drop(screen.getByTestId("dropzone"), { dataTransfer: { files: [new File(["name,note\nPhone,=HYPERLINK(1)\nCable,keep"], "a.csv")] } });
  fireEvent.change(await screen.findByLabelText("Product name (required)"), { target: { value: "0" } });
  const title = screen.getByLabelText("Product title row 2");
  fireEvent.change(title, { target: { value: "Phone" } });
  fireEvent.click(screen.getByLabelText("Approve row 2"));
  expect(screen.getByText("1 of 2 approved")).toBeTruthy();
  expect(screen.getByText("Approved")).toBeTruthy();
  fireEvent.change(title, { target: { value: "Phone 5G" } });
  expect(screen.getByText("0 of 2 approved")).toBeTruthy();
  expect((screen.getByLabelText("Approve row 2") as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(title, { target: { value: "Phone" } });
  fireEvent.click(screen.getByLabelText("Approve row 2"));
  fireEvent.click(screen.getByText("Download validation report"));
  fireEvent.click(screen.getByText("Download approved CSV"));
  const text = await new Promise<string>((done) => { const r = new FileReader(); r.onload = () => done(r.result as string); r.readAsText(blobs[1]!); });
  const report = await new Promise<string>((done) => { const r = new FileReader(); r.onload = () => done(r.result as string); r.readAsText(blobs[0]!); });
  expect(report).toContain("None found in matched columns (Product name)");
  expect(text.replace("\uFEFF", "")).toBe('"name","note","catalogpilot_title"\r\n"Phone","\'=HYPERLINK(1)","Phone"');
});
