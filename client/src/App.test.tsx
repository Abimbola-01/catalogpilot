// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { App } from "./App";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test("shows workspace and connected status", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ status: "ok" }) }));
  render(<App />);
  expect(screen.getByText("No catalogue yet.")).toBeTruthy();
  expect(await screen.findByText("Server connected")).toBeTruthy();
});

test("shows when the server is down", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
  render(<App />);
  expect(await screen.findByText("Server unavailable")).toBeTruthy();
});
