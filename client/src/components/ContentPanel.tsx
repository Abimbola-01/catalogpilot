import { useState, type Dispatch, type SetStateAction } from "react";
import type { ContentField, ContentFlag, ContentItem, GeneratedContent, ProviderInfo } from "../../../server/src/content/types";
import type { ReviewStatus } from "../../../server/src/export/types";
import type { FieldId } from "../../../server/src/mapping/types";
import { checkContent, generateContent } from "../api";

interface Props {
  csvText: string;
  mapping: (FieldId | null)[];
  /** Drafts and decisions live in the parent so the export can use them. */
  drafts: Draft[];
  setDrafts: Dispatch<SetStateAction<Draft[]>>;
}

/** One product's draft and the person's decision. `edited` stays null until a person changes something. */
export interface Draft {
  item: ContentItem;
  edited: GeneratedContent | null;
  flags: ContentFlag[];
  checking: boolean;
  /** Nothing is exported until a person approves it. Editing a draft sets this back to "pending". */
  status: ReviewStatus;
  /** Who wrote the original draft, for example "Template draft (no AI)". */
  writtenBy: string;
}

const FIELD_LABELS: Record<ContentField, string> = {
  title: "Title",
  description: "Description",
  seoTitle: "SEO title",
  metaDescription: "Meta description",
  whatsappCaption: "WhatsApp caption",
};
const ROWS: Record<ContentField, number> = { title: 2, description: 5, seoTitle: 2, metaDescription: 3, whatsappCaption: 4 };
const LIMITS: Partial<Record<ContentField, number>> = { title: 150, seoTitle: 60, metaDescription: 155 };
const FACT_LABELS: { key: keyof ContentItem["facts"]; label: string }[] = [
  { key: "productName", label: "Product name" },
  { key: "brand", label: "Brand" },
  { key: "model", label: "Model" },
  { key: "category", label: "Category" },
  { key: "storage", label: "Storage" },
  { key: "condition", label: "Condition" },
  { key: "warranty", label: "Warranty" },
  { key: "description", label: "Your description" },
  { key: "reference", label: "SKU" },
];

export default function ContentPanel({ csvText, mapping, drafts, setDrafts }: Props) {
  const [provider, setProvider] = useState<ProviderInfo | null>(null);
  const [total, setTotal] = useState(0);
  const [maxPerRequest, setMaxPerRequest] = useState(10);
  const [whatsapp, setWhatsapp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const response = await generateContent(csvText, mapping, { offset: drafts.length, limit: maxPerRequest, whatsapp });
      setProvider(response.provider);
      setTotal(response.totalEligible);
      setMaxPerRequest(response.maxPerRequest);
      setDrafts((current) => [
        ...current,
        ...response.items.map((item) => ({
          item,
          edited: null,
          flags: item.flags,
          checking: false,
          status: "pending" as ReviewStatus,
          writtenBy: response.provider.label,
        })),
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const updateDraft = (row: number, change: (draft: Draft) => Draft) =>
    setDrafts((current) => current.map((draft) => (draft.item.row === row ? change(draft) : draft)));

  function edit(row: number, field: ContentField, value: string) {
    // Any edit removes an earlier approval: what is approved must be exactly what was read.
    updateDraft(row, (draft) => {
      const base = draft.edited ?? draft.item.content;
      return base ? { ...draft, edited: { ...base, [field]: value }, status: "pending" } : draft;
    });
  }

  async function recheck(draft: Draft) {
    const content = draft.edited ?? draft.item.content;
    if (!content) return;
    updateDraft(draft.item.row, (current) => ({ ...current, checking: true }));
    try {
      const result = await checkContent(draft.item.facts, content);
      updateDraft(draft.item.row, (current) => ({ ...current, flags: result.flags, checking: false }));
    } catch {
      updateDraft(draft.item.row, (current) => ({ ...current, checking: false }));
    }
  }

  const reset = (draft: Draft) =>
    updateDraft(draft.item.row, (current) => ({ ...current, edited: null, flags: current.item.flags, status: "pending" }));

  const setStatus = (row: number, status: ReviewStatus) => updateDraft(row, (current) => ({ ...current, status }));

  const approvable = drafts.filter((draft) => draft.item.content && draft.flags.length === 0 && draft.status === "pending");
  function approveAllClean() {
    const ok = window.confirm(
      `Approve ${approvable.length} drafts that have no automatic warnings? Only do this after you have read them: the checks do not prove the text is true.`,
    );
    if (!ok) return;
    const rows = new Set(approvable.map((draft) => draft.item.row));
    setDrafts((current) => current.map((draft) => (rows.has(draft.item.row) ? { ...draft, status: "approved" } : draft)));
  }

  const remaining = Math.max(0, total - drafts.length);
  const batch = Math.min(maxPerRequest, drafts.length === 0 ? maxPerRequest : remaining);
  const approvedCount = drafts.filter((draft) => draft.status === "approved").length;

  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">7. Product content (drafts)</h2>
      <p className="mt-1 text-sm text-slate-600">
        Suggested titles, descriptions and SEO text for each product. Your own data is shown beside each draft so you can
        compare. Edit a draft if you like, then <strong>approve or reject it</strong>. Only approved text is exported, and
        editing an approved draft removes its approval.
      </p>

      {provider && (
        <p className="mt-2 text-sm">
          Written by: <span className="font-medium">{provider.label}</span>.{" "}
          <span className="text-slate-600">
            {provider.isAi
              ? "AI can make mistakes, so contact details are removed before sending and every draft is checked against your data."
              : "Plain templates built only from your data. No AI is used. To use AI writing, the server owner sets it up (see docs/DEPLOYMENT.md)."}
          </span>
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={generate}
          disabled={loading || (drafts.length > 0 && remaining === 0)}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {loading
            ? "Writing…"
            : drafts.length === 0
              ? `Write drafts for the first ${batch} products`
              : remaining === 0
                ? "All products written"
                : `Write the next ${batch} products`}
        </button>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={whatsapp} disabled={drafts.length > 0} onChange={(event) => setWhatsapp(event.target.checked)} />
          Also write WhatsApp captions
        </label>
        {total > 0 && (
          <span className="text-sm text-slate-600">
            {drafts.length} of {total} products written &middot; {approvedCount} approved
          </span>
        )}
      </div>

      {approvable.length > 0 && (
        <button
          type="button"
          onClick={approveAllClean}
          className="mt-3 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100"
        >
          Approve the {approvable.length} drafts with no warnings (after you have read them)
        </button>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}

      <div className="mt-4 space-y-5">
        {drafts.map((draft) => (
          <ContentCard
            key={draft.item.row}
            draft={draft}
            provider={provider}
            onEdit={(field, value) => edit(draft.item.row, field, value)}
            onBlur={() => draft.edited && recheck(draft)}
            onReset={() => reset(draft)}
            onStatus={(status) => setStatus(draft.item.row, status)}
          />
        ))}
      </div>
    </section>
  );
}

interface CardProps {
  draft: Draft;
  provider: ProviderInfo | null;
  onEdit: (field: ContentField, value: string) => void;
  onBlur: () => void;
  onReset: () => void;
  onStatus: (status: ReviewStatus) => void;
}

const STATUS_BADGES: Record<ReviewStatus, { text: string; style: string }> = {
  pending: { text: "Not reviewed", style: "bg-slate-100 text-slate-700" },
  approved: { text: "Approved", style: "bg-green-100 text-green-800" },
  rejected: { text: "Rejected", style: "bg-red-100 text-red-800" },
};

/** One product: the seller's own data on the left, the editable suggestion, its checks and the decision on the right. */
export function ContentCard({ draft, provider, onEdit, onBlur, onReset, onStatus }: CardProps) {
  const { item } = draft;
  const content = draft.edited ?? item.content;
  const fields = (Object.keys(FIELD_LABELS) as ContentField[]).filter(
    (field) => field !== "whatsappCaption" || (content && content.whatsappCaption !== ""),
  );
  const badge = STATUS_BADGES[draft.status];

  return (
    <article className="rounded-lg border border-slate-300 bg-white">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2 text-sm">
        <span>
          <span className="text-slate-500">Row {item.row}</span> &middot; <span className="font-medium">{item.facts.productName}</span>
        </span>
        <span className="flex items-center gap-2">
          {content && <span className={`rounded px-1.5 py-0.5 text-xs ${badge.style}`}>{badge.text}</span>}
          {draft.edited && (
            <>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">Edited by you</span>
              <button type="button" onClick={onReset} className="text-xs text-slate-600 underline">
                Reset to the original draft
              </button>
            </>
          )}
        </span>
      </header>

      <div className="grid gap-4 p-3 md:grid-cols-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Your data</h3>
          <dl className="mt-2 space-y-1 text-sm">
            {FACT_LABELS.filter(({ key }) => item.facts[key] !== "").map(({ key, label }) => (
              <div key={key}>
                <dt className="inline text-slate-500">{label}: </dt>
                <dd className="inline">{item.facts[key]}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Suggested by {provider?.label ?? "the writer"} (editable)
          </h3>
          {item.error || !content ? (
            <p role="alert" className="mt-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
              {item.error ?? "No draft was written for this product."}
            </p>
          ) : (
            <div className="mt-2 space-y-3">
              {fields.map((field) => {
                const limit = LIMITS[field];
                const length = content[field].length;
                return (
                  <label key={field} className="block text-sm">
                    <span className="font-medium">{FIELD_LABELS[field]}</span>
                    {limit && (
                      <span className={"ml-2 text-xs " + (length > limit ? "text-red-700" : "text-slate-500")}>
                        ({length}/{limit})
                      </span>
                    )}
                    <textarea
                      value={content[field]}
                      rows={ROWS[field]}
                      onChange={(event) => onEdit(field, event.target.value)}
                      onBlur={onBlur}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-sm"
                    />
                  </label>
                );
              })}

              {draft.checking && <p className="text-xs text-slate-500">Checking your edit…</p>}
              {draft.flags.length === 0 ? (
                <p className="rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-xs text-green-800">
                  Automatic checks found nothing. A person must still read this before it is used.
                </p>
              ) : (
                <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <p className="font-medium">Please check:</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {draft.flags.map((flag, index) => (
                      <li key={index}>
                        {FIELD_LABELS[flag.field]}: {flag.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
                {draft.status === "approved" ? (
                  <button type="button" onClick={() => onStatus("pending")} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100">
                    Undo approval
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onStatus("approved")}
                    disabled={draft.checking}
                    className="rounded-lg bg-green-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {draft.flags.length > 0 ? "Approve anyway (I have checked the warnings)" : "Approve"}
                  </button>
                )}
                {draft.status === "rejected" ? (
                  <button type="button" onClick={() => onStatus("pending")} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100">
                    Undo rejection
                  </button>
                ) : (
                  <button type="button" onClick={() => onStatus("rejected")} className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-sm text-red-800 hover:bg-red-50">
                    Reject
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
