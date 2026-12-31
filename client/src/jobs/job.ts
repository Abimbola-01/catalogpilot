export const PACKAGES = [
  { id: "pilot", label: "Pilot", limit: 10 },
  { id: "small", label: "Small cleanup", limit: 25 },
  { id: "medium", label: "Medium improvement", limit: 100 },
  { id: "large", label: "Large optimisation", limit: 300 },
  { id: "seo", label: "Product SEO", limit: 25 },
  { id: "premium", label: "Premium preparation", limit: 50 },
];
export const STATUSES = ["Received", "Processing", "In review", "Approved by seller", "Delivered"];
export const CHECKLIST = [
  "Original file saved unchanged",
  "Questions on missing or conflicting facts sent to seller",
  "Every exported product reviewed",
  "Approved CSV downloaded",
  "Validation report downloaded",
  "Seller approved the deliverables",
  "Payment confirmed",
];
export interface Job { ref: string; packageId: string; status: string; done: string[]; file: string; rows: number; minutes: string }

export const newJob = (): Job => ({ ref: "", packageId: "pilot", status: "Received", done: [], file: "", rows: 0, minutes: "" });
export const canDeliver = (job: Job) => job.ref.trim() !== "" && CHECKLIST.every((c) => job.done.includes(c));
export const overLimit = (job: Job) => job.rows > (PACKAGES.find((p) => p.id === job.packageId)?.limit ?? Infinity);
