/** Small text helpers shared by the checks. None of them change the stored catalogue. */

/** Removes zero-width characters, turns odd spaces into normal ones and trims. */
export function tidy(value: string, keepInnerSpacing = false): string {
  const visible = value.replace(/[\u200B\u2060\uFEFF]/g, "").replace(/\u00A0/g, " ");
  // Descriptions keep their line breaks and inner layout.
  return (keepInnerSpacing ? visible : visible.replace(/[ \t]{2,}/g, " ")).trim();
}

export const clean = (value: string) => tidy(value).replace(/\s+/g, " ");

const CURRENCIES: Record<string, string> = {
  ngn: "NGN", "₦": "NGN", n: "NGN", naira: "NGN",
  usd: "USD", "us$": "USD", "us dollar": "USD", "us dollars": "USD",
  gbp: "GBP", "£": "GBP", eur: "EUR", "€": "EUR",
};
export const canonicalCurrency = (value: string): string | undefined => CURRENCIES[clean(value).toLowerCase()];

export const currencyInPrice = (price: string): string | undefined =>
  price.trim().match(/^(₦|NGN|N|USD|£|€)/i)?.[0];

const PRICE = /^-?\s*(?:₦|NGN|N|\$|USD|£|€)?\s*-?((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)$/i;

export function parsePrice(value: string): number | undefined {
  const text = value.trim();
  const match = text.match(PRICE);
  if (!match) return undefined;
  const amount = Number(match[1]!.replace(/,/g, ""));
  return text.includes("-") ? -amount : amount;
}
