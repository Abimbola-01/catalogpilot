import type { ContentProvider, ProviderInput } from "./provider";
import type { GeneratedContent } from "./types";

const clean = (value: string) => value.trim().replace(/\s+/g, " ");

/** Cuts at a word boundary so the text is never longer than `max`. */
export function truncateWords(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  const lastSpace = cut.lastIndexOf(" ");
  const shortened = lastSpace > 0 ? cut.slice(0, lastSpace) : text.slice(0, max);
  return shortened.replace(/[\s,;:.\-\u2013|(]+$/, "").trim();
}

/**
 * Writes plain, factual drafts using ONLY the seller's own fields. No AI, no invented details, no casing guesses.
 * It is the default provider: it needs no key and costs nothing, and it is clearly labelled as a template.
 */
export function createTemplateProvider(): ContentProvider {
  return {
    info: { id: "template", label: "Template draft (no AI)", isAi: false },
    async generate(input: ProviderInput, options): Promise<GeneratedContent> {
      const name = clean(input.productName);
      const brand = clean(input.brand);
      const storage = clean(input.storage);
      const condition = clean(input.condition);
      const warranty = clean(input.warranty);
      const model = clean(input.model);
      const category = clean(input.category);

      const nameCompact = name.toLowerCase().replace(/\s/g, "");
      const brandPart = brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ` : "";
      const storagePart = storage && !nameCompact.includes(storage.toLowerCase().replace(/\s/g, "")) ? ` ${storage}` : "";
      const base = `${brandPart}${name}${storagePart}`.trim();
      const title = condition ? `${base} (${condition})` : base;

      const facts: string[] = [];
      if (condition) facts.push(`Condition: ${condition}.`);
      if (storage) facts.push(`Storage: ${storage}.`);
      if (model) facts.push(`Model: ${model}.`);
      if (warranty) facts.push(`Warranty: ${warranty}.`);
      if (category) facts.push(`Category: ${category}.`);

      // the condition is already in the title, so it is not repeated here
      const metaFacts = warranty ? `Warranty: ${warranty}.` : "";

      return {
        title,
        description: [`${base}.`, ...facts].join(" "),
        seoTitle: truncateWords(title, 60),
        metaDescription: truncateWords(`${title}. ${metaFacts} Send us a message to order.`.replace(/\s+/g, " ").trim(), 155),
        whatsappCaption: options.whatsappCaption
          ? [title, condition && `Condition: ${condition}`, storage && `Storage: ${storage}`, warranty && `Warranty: ${warranty}`, "Interested? Send us a message."]
              .filter(Boolean)
              .join("\n")
          : "",
      };
    },
  };
}
