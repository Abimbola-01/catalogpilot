/**
 * Removes personal contact details before text leaves the server for an AI provider.
 * Sellers often paste phone numbers, emails and WhatsApp links into product descriptions.
 */
export function redactPersonalData(text: string): string {
  return text
    .replace(/https?:\/\/\S+|\bwww\.\S+|\bwa\.me\/\S+/gi, "[link removed]")
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[email removed]")
    .replace(/(?:\+?234|\b0)[\s-]?[789][01]\d[\s-]?\d{3}[\s-]?\d{4}\b/g, "[phone removed]")
    .replace(/\+\d[\d\s-]{8,}\d/g, "[phone removed]");
}
