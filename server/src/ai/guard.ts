import type { ProductFacts } from "@catalogpilot/shared";

/**
 * Word and number checks on AI text. They catch common inventions, not every false statement,
 * so a person still has to check each suggestion.
 */
const CLAIMS: [string, RegExp][] = [
  ["warranty", /\b(warrant(y|ies)|guarantee[ds]?)\b/g],
  ["delivery", /\b(deliver(y|ed|s)?|shipping|ships?|dispatch(ed)?|pick ?up|nationwide)\b/g],
  ["availability", /\b(in stock|out of stock|available|availability|sold out|limited|hurry|pre-?order)\b/g],
  ["condition", /\b(brand[- ]new|new|used|refurbished|sealed|open[- ]box|unused|pre-owned)\b/g],
  ["price", /(₦|\$|£|€)|\b(ngn|usd|naira|discount(ed)?|cheap(est)?|affordable|free|sales?|offer|deal|price)\b/g],
  ["marketing claim", /\b(best|original|genuine|authentic|official|premium|ultimate|leading|fastest|top[- ]quality|high[- ]quality|long[- ]lasting|powerful|durable|perfect|unbeatable|trusted|quality)\b|#1/g],
  ["feature", /\b(water[- ]?(proof|resistant)|amoled|oled|retina|5g|4g|lte|dual[- ]sim|fast[- ]charg(e|ing)|wireless|bluetooth|noise[- ]cancell?(ing|ation)|face id|fingerprint|unlocked)\b/g],
  ["colour", /\b(black|white|blue|red|green|gold|silver|gr[ae]y|purple|pink)\b/g],
];
const NUMBER = /\d+(?:\.\d+)?/g;
const MEASURE = /(\d+(?:\.\d+)?)[ -]?(gb|tb|mb|mah|mp|hz|w|inch(?:es)?|"|years?|months?|weeks?|days?|hours?)(?![a-z])/g;

const normalise = (text: string) => text.toLowerCase().replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/\s+/g, " ");
const measures = (text: string) =>
  [...text.matchAll(MEASURE)].map((m) => m[1]! + m[2]!.replace(/^(inches|inch|")$/, "in").replace(/s$/, ""));

export function findProblems(output: string, facts: ProductFacts): string[] {
  const source = normalise(Object.values(facts).join(" | "));
  const text = normalise(output);
  const problems = new Set<string>();

  const numbers = new Set(source.match(NUMBER) ?? []);
  for (const n of text.match(NUMBER) ?? [])
    if (!numbers.has(n)) problems.add(`The number “${n}” is not in your product data.`);
  const known = new Set(measures(source));
  for (const m of measures(text))
    if (!known.has(m)) problems.add(`The measurement “${m}” is not in your product data.`);

  const warranty = facts.warranty?.trim();
  const hasWarranty = !!warranty && !/^(no|none|nil|no warranty)$/i.test(warranty);
  for (const [label, pattern] of CLAIMS) {
    for (const match of text.matchAll(pattern)) {
      const word = match[0];
      if (label === "warranty" && hasWarranty) continue;
      if (label === "price" && facts.price && /^(₦|\$|£|€|ngn|usd|naira|price)$/.test(word)) continue;
      const escaped = word.replace(/[$()*+.?[\\\]^{|}]/g, "\\$&");
      const supplied = new RegExp(`(?<![a-z])${escaped}(?![a-z])`).test(source);
      if (!supplied) problems.add(`Unsupported ${label} claim: “${word}”.`);
    }
  }
  return [...problems];
}
