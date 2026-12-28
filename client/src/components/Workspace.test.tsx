// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { Workspace } from "./Workspace";

afterEach(cleanup);

const drop = (...files: File[]) => fireEvent.drop(screen.getByTestId("dropzone"), { dataTransfer: { files } });
const csv = (text: string, name = "stock.csv") => new File([text], name);

test("uploads, previews, maps and validates", async () => {
  render(<Workspace />);
  drop(csv("Item,Colour\nPhone,Black\n,Blue"));
  expect(await screen.findByText("2 rows, 2 columns, 1 empty cells")).toBeTruthy();
  expect(screen.getByText("Mapping is not complete")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Product name (required)"), { target: { value: "0" } });
  expect(screen.getByText("Kept as they are: Colour")).toBeTruthy();
  expect(screen.getByText("Product name is missing (required): 1")).toBeTruthy();
});

test("pages through rows", async () => {
  render(<Workspace />);
  drop(csv("name\n" + Array.from({ length: 30 }, (_, i) => `item-${i}`).join("\n")));
  expect(await screen.findByText("Page 1 of 2")).toBeTruthy();
  expect(screen.queryByText("item-29")).toBeNull();
  fireEvent.click(screen.getByText("Next"));
  expect(screen.getByText("item-29")).toBeTruthy();
});

test("rejects a wrong file type and keeps the current catalogue", async () => {
  render(<Workspace />);
  drop(csv("name\nPhone"));
  await screen.findByText("Preview of your uploaded file");
  drop(csv("x", "photo.png"));
  expect((await screen.findByRole("alert")).textContent).toContain(".csv");
  expect(screen.getByText("stock.csv")).toBeTruthy();
});

test("rejects two files at once", () => {
  render(<Workspace />);
  drop(csv("a"), csv("b"));
  expect(screen.getByRole("alert").textContent).toContain("one file");
});
