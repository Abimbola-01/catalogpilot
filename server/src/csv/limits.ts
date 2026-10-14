/** Hard limits for CSV uploads. The server is the authority; the client mirrors them for fast feedback. */
export const CSV_LIMITS = {
  maxBytes: 2 * 1024 * 1024, // 2 MB
  maxRows: 5000, // data rows, excluding the header
  maxColumns: 50,
  previewRows: 20,
  maxIssuesReturned: 100,
} as const;
