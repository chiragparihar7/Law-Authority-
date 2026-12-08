/**
 * Shared editorial / legal-review status helpers for the admin UI.
 * Mirrors CONTENT_STATUSES in apps/api/src/models/shared/contentWorkflow.ts.
 */
export const CONTENT_STATUSES = [
  "draft",
  "in_review",
  "approved",
  "rejected",
  "published",
  "archived",
] as const;

export type ContentStatus = (typeof CONTENT_STATUSES)[number];

const LABELS: Record<ContentStatus, string> = {
  draft: "Draft",
  in_review: "In legal review",
  approved: "Approved",
  rejected: "Rejected",
  published: "Published",
  archived: "Archived",
};

const BADGES: Record<ContentStatus, string> = {
  draft: "bg-slate-100 text-slate-700 ring-slate-200",
  in_review: "bg-amber-50 text-amber-800 ring-amber-200",
  approved: "bg-sky-50 text-sky-800 ring-sky-200",
  rejected: "bg-red-50 text-red-700 ring-red-200",
  published: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  archived: "bg-zinc-100 text-zinc-600 ring-zinc-200",
};

export function isContentStatus(value: unknown): value is ContentStatus {
  return (
    typeof value === "string" &&
    (CONTENT_STATUSES as readonly string[]).includes(value)
  );
}

export function statusLabel(status: string): string {
  return isContentStatus(status) ? LABELS[status] : status;
}

export function statusBadgeClass(status: string): string {
  return isContentStatus(status) ? BADGES[status] : BADGES.draft;
}

/** Options for status filter dropdowns, including "All statuses". */
export const STATUS_FILTER_OPTIONS: { value: "" | ContentStatus; label: string }[] = [
  { value: "", label: "All statuses" },
  ...CONTENT_STATUSES.map((value) => ({ value, label: LABELS[value] })),
];
