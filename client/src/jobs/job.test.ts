import { describe, expect, it } from "vitest";
import { canDeliver, CHECKLIST, newJob, overLimit } from "./job";

describe("job rules", () => {
  it("needs a reference and the full checklist to deliver", () => {
    const job = { ...newJob(), ref: "CP-001", done: [...CHECKLIST] };
    expect(canDeliver(job)).toBe(true);
    expect(canDeliver({ ...job, ref: " " })).toBe(false);
    expect(canDeliver({ ...job, done: CHECKLIST.slice(1) })).toBe(false);
  });
  it("flags files above the package limit", () => {
    expect(overLimit({ ...newJob(), rows: 10 })).toBe(false);
    expect(overLimit({ ...newJob(), rows: 11 })).toBe(true);
  });
});
