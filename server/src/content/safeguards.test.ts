import { describe, expect, it } from "vitest";
import { checkContent, LIMITS } from "./safeguards";
import type { GeneratedContent, SourceFacts } from "./types";

const facts: SourceFacts = {
  productName: "Samsung Galaxy A14 4/64GB",
  brand: "Samsung",
  model: "SM-A145F",
  category: "Phones",
  storage: "64GB",
  condition: "Brand new",
  warranty: "12 months",
  description: "Dual SIM",
  reference: "SG-A14-64",
};

const clean: GeneratedContent = {
  title: "Samsung Galaxy A14 4/64GB (Brand new)",
  description: "Samsung Galaxy A14 4/64GB. Condition: Brand new. Storage: 64GB. Model: SM-A145F. Warranty: 12 months. Dual SIM.",
  seoTitle: "Samsung Galaxy A14 4/64GB (Brand new)",
  metaDescription: "Samsung Galaxy A14 4/64GB (Brand new). Warranty: 12 months. Send us a message to order.",
  whatsappCaption: "",
};
const withText = (patch: Partial<GeneratedContent>, f: SourceFacts = facts) => checkContent(f, { ...clean, ...patch });
const codes = (flags: ReturnType<typeof checkContent>) => flags.map((flag) => flag.code);

describe("checkContent: clean text", () => {
  it("finds nothing wrong with text built from the seller's own facts", () => {
    expect(checkContent(facts, clean)).toEqual([]);
  });

  it("ignores spacing and punctuation differences in units, small counts and ordinals", () => {
    expect(withText({ description: "Storage: 64 GB, 1st choice for 2 SIM slots. Warranty: 12 months." })).toEqual([]);
  });
});

describe("checkContent: invented specifications", () => {
  it("flags numbers with units that are not in the data", () => {
    for (const phrase of ["6.7 inch display", "5000mAh battery", "128GB storage", "50MP camera", "5G ready", "120Hz screen"]) {
      expect(codes(withText({ description: `Great phone with ${phrase}.` })), phrase).toContain("number_not_in_source");
    }
  });

  it("flags model-like tokens that are not in the data", () => {
    expect(codes(withText({ title: "Samsung Galaxy A15 4/64GB" }))).toContain("model_not_in_source");
    expect(codes(withText({ description: "Shoots in 4K." }))).toContain("model_not_in_source");
  });

  it("allows a different unit written for a number that is in the data only when it matches", () => {
    expect(codes(withText({ description: "Storage: 64TB." }))).toContain("number_not_in_source");
  });

  it("flags a changed warranty length", () => {
    expect(codes(withText({ description: "Comes with a 24 months warranty." }))).toContain("number_not_in_source");
  });

  it("flags each invented value once per field", () => {
    const flags = withText({ description: "128GB model. Yes, the 128GB one." }).filter((flag) => flag.text === "128gb");
    expect(flags).toHaveLength(1);
  });
});

describe("checkContent: prices", () => {
  it("flags any price in the text", () => {
    for (const phrase of ["Only \u20A6150,000", "NGN 150000", "Price: $200", "N150,000 only"]) {
      expect(codes(withText({ description: phrase })), phrase).toContain("price_mentioned");
    }
  });
});

describe("checkContent: condition", () => {
  it("flags a condition claim that contradicts the data", () => {
    expect(codes(withText({ title: "Samsung Galaxy A14 UK used" }))).toContain("condition_claim");
    expect(codes(withText({ description: "A refurbished phone." }))).toContain("condition_claim");
  });

  it("flags a new claim when the data says used, and accepts a used claim", () => {
    const used = { ...facts, condition: "UK used" };
    const neutral = { title: "Samsung Galaxy A14", seoTitle: "Samsung Galaxy A14", metaDescription: "Samsung Galaxy A14 64GB" };
    expect(codes(withText({ ...neutral, description: "Brand new in box." }, used))).toContain("condition_claim");
    expect(withText({ ...neutral, description: "Condition: UK used. A used phone. Warranty: 12 months." }, used)).toEqual([]);
  });

  it("flags the original Brand new title once the data says used", () => {
    const used = { ...facts, condition: "UK used" };
    const fields = withText({}, used).filter((f) => f.code === "condition_claim").map((f) => f.field);
    expect(fields).toEqual(["title", "description", "seoTitle", "metaDescription"]);
  });

  it("flags any condition claim when the data has no condition", () => {
    const blank = { ...facts, condition: "" };
    expect(codes(withText({ description: "Brand new phone." }, blank))).toContain("condition_claim");
  });

  it("does not treat the plain word 'new' as a condition claim", () => {
    const used = { ...facts, condition: "UK used" };
    const neutral = { title: "Samsung Galaxy A14", seoTitle: "Samsung Galaxy A14", metaDescription: "Samsung Galaxy A14 64GB" };
    const flags = withText({ ...neutral, description: "A new way to stay connected. Condition: UK used." }, used);
    expect(flags.filter((f) => f.code === "condition_claim")).toEqual([]);
  });
});

describe("checkContent: warranty, delivery and unverifiable claims", () => {
  it("flags a warranty when the data has none", () => {
    const none = { ...facts, warranty: "" };
    expect(codes(withText({ description: "Comes with warranty." }, none))).toContain("warranty_claim");
    expect(codes(withText({ description: "Comes with warranty." }))).not.toContain("warranty_claim");
  });

  it("flags stock and delivery promises", () => {
    for (const phrase of ["Available now", "In stock", "Free delivery nationwide", "Same-day delivery in Lagos", "Pay on delivery"]) {
      expect(codes(withText({ description: phrase })), phrase).toContain("availability_or_delivery_claim");
    }
  });

  it("flags claims that cannot be verified", () => {
    for (const phrase of ["The best phone", "100% genuine", "Original charger", "Cheapest in Lagos", "Guaranteed quality"]) {
      expect(codes(withText({ description: phrase })), phrase).toContain("unverifiable_claim");
    }
  });
});

describe("checkContent: length and empty fields", () => {
  it("enforces the SEO limits exactly", () => {
    expect(codes(withText({ seoTitle: "x".repeat(LIMITS.seoTitle) }))).not.toContain("too_long");
    expect(codes(withText({ seoTitle: "x".repeat(LIMITS.seoTitle + 1) }))).toContain("too_long");
    expect(codes(withText({ metaDescription: "x".repeat(LIMITS.metaDescription + 1) }))).toContain("too_long");
  });

  it("flags empty required fields but not an empty WhatsApp caption", () => {
    const flags = withText({ title: "  ", whatsappCaption: "" });
    expect(flags.filter((f) => f.code === "empty_field").map((f) => f.field)).toEqual(["title"]);
  });

  it("checks the WhatsApp caption like every other field", () => {
    const flags = withText({ whatsappCaption: "Only \u20A6150,000, free delivery!" });
    expect(flags.every((f) => f.field === "whatsappCaption")).toBe(true);
    expect(codes(flags)).toEqual(expect.arrayContaining(["price_mentioned", "availability_or_delivery_claim"]));
  });
});
