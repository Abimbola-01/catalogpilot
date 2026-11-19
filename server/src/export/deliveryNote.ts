import type { ExportSummary } from "./types";

export interface NoteOptions {
  customerName?: string;
  senderName?: string;
  packageName?: string;
  feedbackLink?: string;
}

/** One line of plain text, so a pasted name or link can never add lines or odd characters to the message. */
const oneLine = (value: string | undefined, max = 100) => (value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const count = (n: number, singular: string, plural = `${singular}s`) => `${n} ${n === 1 ? singular : plural}`;

/**
 * A ready-to-send message for the customer. It states only what the export summary shows (counts and what was left out),
 * makes no promise about results, and reminds the customer that prices, stock, warranty, condition and delivery are theirs to confirm.
 */
export function buildDeliveryNote(
  summary: ExportSummary,
  files: { catalogue: string; report: string },
  options: NoteOptions = {},
): string {
  const customer = oneLine(options.customerName) || "there";
  const sender = oneLine(options.senderName) || "[Your name]";
  const packageName = oneLine(options.packageName);
  const link = oneLine(options.feedbackLink, 300);
  const withoutText = summary.exportedRows - summary.approved;

  const lines: string[] = [
    `Hello ${customer},`,
    "",
    "Your catalogue clean-up is ready. There are two files:",
    "",
    `1. ${files.catalogue} - your catalogue. Your original columns are exactly as you sent them. Everything I added is in separate columns that start with "cp_". The "cp_written_by" column says who wrote each approved text.`,
    `2. ${files.report} - a row-by-row list of what I found, with the most important items first.`,
    "",
    "Summary",
    `- Products checked: ${summary.totalRows}. In the catalogue file: ${summary.exportedRows}.` +
      (summary.excludedRows > 0
        ? ` Left out: ${summary.excludedRows}, because their cells looked shifted and I could not place them safely. They are listed in the report so you can fix them and send them again.`
        : ""),
    `- New text approved for ${count(summary.approved, "product")}.` +
      (withoutText > 0 ? ` The other ${withoutText} ${withoutText === 1 ? "has" : "have"} no new text in this file.` : ""),
  ];
  if (summary.tidiedCells > 0) {
    lines.push(`- Tidy-ups applied: ${count(summary.tidiedCells, "cell")}, in separate "cp_tidied_" columns. Your own columns were not changed.`);
  }
  lines.push(`- In the report: ${count(summary.reportErrors, "error")}, ${count(summary.reportWarnings, "warning")}, ${count(summary.reportNotes, "note")}.`);
  if (summary.missingPrices > 0) lines.push(`- Products with no price: ${summary.missingPrices}.`);
  if (summary.duplicateGroups > 0) {
    lines.push(`- Groups of rows that might be the same product: ${summary.duplicateGroups}. Please decide which to keep; I did not remove anything.`);
  }
  if (summary.approvedWithWarnings > 0) {
    lines.push(`- ${count(summary.approvedWithWarnings, "approved text")} still ${summary.approvedWithWarnings === 1 ? "carries" : "carry"} a warning in the "cp_checks" column. Please read ${summary.approvedWithWarnings === 1 ? "it" : "them"} before using.`);
  }

  lines.push(
    "",
    "Please check",
    "- Prices, stock, warranty, condition and delivery details are yours. I do not change them, so please confirm them before you upload anything to your store.",
    '- Start with the rows marked "error" in the report.',
  );
  if (packageName) lines.push("", `Package: ${packageName}.`);
  lines.push(
    "",
    link ? `If you have two minutes, I would value your feedback: ${link}` : "If you have a minute, tell me what was useful and what was missing.",
    "",
    "Thank you,",
    sender,
  );
  return lines.join("\n");
}
