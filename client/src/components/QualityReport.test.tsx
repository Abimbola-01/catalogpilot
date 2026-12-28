// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Workspace } from "./Workspace";

afterEach(cleanup);

test("shows the report, approves a change and undoes it", async () => {
  render(<Workspace />);
  fireEvent.drop(screen.getByTestId("dropzone"), { dataTransfer: { files: [new File(["name\n Phone \nPhone"], "s.csv")] } });
  await screen.findByText("Preview of your uploaded file");
  expect(screen.queryByText("Catalogue quality report")).toBeNull();
  fireEvent.change(screen.getByLabelText("Product name (required)"), { target: { value: "0" } });
  expect(screen.getByText("Possible duplicate")).toBeTruthy();

  fireEvent.click(screen.getByLabelText("Select row 2, name"));
  fireEvent.click(screen.getByText("Approve selected (1)"));
  expect(screen.getByText("1 approved change(s)")).toBeTruthy();
  expect(screen.getByText("Exact duplicate")).toBeTruthy();

  fireEvent.click(screen.getByLabelText("Undo row 2, name"));
  expect(screen.queryByText("1 approved change(s)")).toBeNull();
  expect(screen.getByText("Possible duplicate")).toBeTruthy();
});

test("a second upload replaces the report without React key errors", async () => {
  const errors = vi.spyOn(console, "error");
  render(<Workspace />);
  const upload = async (name: string) => {
    fireEvent.drop(screen.getByTestId("dropzone"), { dataTransfer: { files: [new File(["name\n Phone "], name)] } });
    await screen.findByText(name);
    fireEvent.change(screen.getByLabelText("Product name (required)"), { target: { value: "0" } });
  };
  await upload("first.csv");
  await upload("second.csv");
  expect(screen.getAllByText("Catalogue quality report")).toHaveLength(1);
  expect(errors).not.toHaveBeenCalled();
  errors.mockRestore();
});
