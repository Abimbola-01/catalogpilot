import type { ContentField, ContentFlag, ContentFlagCode, GeneratedContent, SourceFacts } from "./types";

/**
 * Automatic checks that compare written text with the seller's own data. They catch invented numbers, model numbers,
 * prices, condition, warranty and delivery claims. They do NOT prove the text is true: a person must still read and
 * approve it. A word the checks cannot recognise (for example an invented product edition name) can slip through.
 */

export const LIMITS = { title: 150, seoTitle: 60, metaDescription: 155 } as const;
const FIELDS: ContentField[] = ["title", "description", "seoTitle", "metaDescription", "whatsappCaption"];
const REQUIRED: ContentField[] = ["title", "description", "seoTitle", "metaDescription"];

const UNIT_JOIN = /(\d)\s+(gb|tb|mb|mah|mp|hz|inch|months?|years?|days?)\b/gi;
const NUMBER_TOKEN = /^\d+(?:[.,]\d+)*(?:gb|tb|mb|mah|mp|hz|inch|in|months?|years?|days?|w|g|%)?$/;
const ORDINAL = /^\d+(?:st|nd|rd|th)$/;

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(UNIT_JOIN, "$1$2")
    .replace(/(?<!\d),|,(?!\d)/g, " ")
    .split(/[^a-z0-9.,%]+/)
    .map((token) => token.replace(/^[.,]+|[.,]+$/g, ""))
    .filter(Boolean);
}

const PRICE = /(?:₦|\$|£|€)\s?\d|\b(?:ngn|usd|naira)\b|\bn\s?\d{2,}/i;
const AVAILABILITY =
  /\b(?:in stock|available now|ready stock|limited stock|while stocks? last|free (?:delivery|shipping)|(?:same|next)[- ]day (?:delivery|shipping)|fast (?:delivery|shipping)|nationwide (?:delivery|shipping)|delivery (?:within|in)|pay on delivery|we deliver|door ?step delivery)\b/i;
const UNVERIFIABLE =
  /\b(?:best|cheapest|lowest price|#1|number one|no\.? ?1|100%|genuine|authentic|original|guaranteed|top[- ]rated|best[- ]?selling|unbeatable|premium quality|certified)\b/i;
const WARRANTY = /\bwarrant(?:y|ies)\b|\bguarantee(?:d|s)?\b/i;

const CONDITION_PHRASES: { cls: "new" | "used" | "refurbished"; pattern: RegExp }[] = [
  { cls: "new", pattern: /\bbrand[- ]new\b|\bnew in box\b|\bfactory[- ]sealed\b|\bsealed\b/i },
  { cls: "used", pattern: /\buk[- ]used\b|\bus[- ]used\b|\bfairly[- ]used\b|\btokunbo\b|\bforeign[- ]used\b|\bpre[- ]owned\b|\bsecond[- ]hand\b|\bused\b/i },
  { cls: "refurbished", pattern: /\brefurbished\b|\bopen[- ]box\b|\brenewed\b/i },
];

const CONDITION_CLASS: Record<string, "new" | "used" | "refurbished"> = {
  brandnew: "new",
  new: "new",
  sealed: "new",
  newinbox: "new",
  ukused: "used",
  usused: "used",
  fairlyused: "used",
  used: "used",
  tokunbo: "used",
  foreignused: "used",
  preowned: "used",
  secondhand: "used",
  refurbished: "refurbished",
  openbox: "refurbished",
  renewed: "refurbished",
};

const shorten = (text: string) => (text.length > 60 ? `${text.slice(0, 60)}…` : text);

export function checkContent(facts: SourceFacts, content: GeneratedContent): ContentFlag[] {
  const flags: ContentFlag[] = [];
  const seen = new Set<string>();
  const add = (code: ContentFlagCode, field: ContentField, message: string, text: string) => {
    const key = `${code}|${field}|${text.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    flags.push({ code, field, message, text: shorten(text) });
  };

  const sourceTokens = tokenize(
    [facts.productName, facts.brand, facts.model, facts.category, facts.storage, facts.condition, facts.warranty, facts.description].join(" "),
  );
  const sourceTokenSet = new Set(sourceTokens);
  const allowedNumbers = new Set<string>();
  for (const token of sourceTokens) {
    if (!NUMBER_TOKEN.test(token)) continue;
    const normalised = token.replace(/,/g, "");
    allowedNumbers.add(normalised);
    allowedNumbers.add(normalised.match(/^\d+(?:\.\d+)?/)![0]);
  }

  const sourceCondition = CONDITION_CLASS[facts.condition.toLowerCase().replace(/[^a-z0-9]/g, "")];
  const hasSourceWarranty = facts.warranty.trim() !== "";

  for (const field of FIELDS) {
    const text = content[field];

    if (REQUIRED.includes(field) && text.trim() === "") {
      add("empty_field", field, "This field is empty.", "");
      continue;
    }
    if (field in LIMITS && text.length > LIMITS[field as keyof typeof LIMITS]) {
      add("too_long", field, `${text.length} characters; the limit is ${LIMITS[field as keyof typeof LIMITS]}.`, `${text.length} characters`);
    }

    for (const token of tokenize(text)) {
      if (NUMBER_TOKEN.test(token)) {
        const normalised = token.replace(/,/g, "");
        if (/^\d+$/.test(normalised) && Number(normalised) <= 10) continue; // small counts like "2 colours" are not specs
        if (!allowedNumbers.has(normalised)) {
          add("number_not_in_source", field, `"${token}" is not in your data for this product. Check it before using it.`, token);
        }
      } else if (/\d/.test(token) && /[a-z]/.test(token) && !ORDINAL.test(token) && !sourceTokenSet.has(token)) {
        add("model_not_in_source", field, `"${token}" looks like a model or specification that is not in your data. Check it.`, token);
      }
    }

    const price = text.match(PRICE);
    if (price) add("price_mentioned", field, "Mentions a price. Prices must come from your file, so check this.", price[0]);

    for (const { cls, pattern } of CONDITION_PHRASES) {
      const match = text.match(pattern);
      if (match && cls !== sourceCondition) {
        add("condition_claim", field, `Says "${match[0]}" but your file says the condition is ${facts.condition ? `"${facts.condition}"` : "blank"}.`, match[0]);
      }
    }

    const warranty = text.match(WARRANTY);
    if (warranty && !hasSourceWarranty) {
      add("warranty_claim", field, "Mentions a warranty but your file has no warranty for this product.", warranty[0]);
    }

    const availability = text.match(AVAILABILITY);
    if (availability) {
      add("availability_or_delivery_claim", field, "Makes a stock or delivery promise that is not in your file. Only you can confirm it.", availability[0]);
    }

    const unverifiable = text.match(UNVERIFIABLE);
    if (unverifiable) {
      add("unverifiable_claim", field, `"${unverifiable[0]}" is a claim that cannot be checked from your data.`, unverifiable[0]);
    }
  }

  return flags;
}
