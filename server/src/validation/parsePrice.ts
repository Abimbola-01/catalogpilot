/**
 * Reads a price written the way Nigerian sellers commonly write it, for CHECKING only.
 * The original text is never changed. Returns null when the text is not a clear amount.
 *
 * Accepted: 585000, 585,000, ₦585,000, N585,000, NGN 585,000, 585,000.00
 * Rejected: blank, words, 1.150.000, 12,50 (ambiguous separators), negative numbers.
 */
export function parsePrice(raw: string): number | null {
  const withoutCurrency = raw.trim().replace(/^(₦|ngn|n)\s*/i, "");
  if (withoutCurrency === "") return null;
  // Thousands separators must be commas in groups of three (or absent).
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(withoutCurrency)) return null;
  return Number(withoutCurrency.replace(/,/g, ""));
}
