import { adminApi } from "@/lib/admin-api";
import type { AdminRole } from "@/lib/admin-auth";
import { statusBadgeClass, statusLabel } from "@/lib/content-status";
import { workflowAction } from "@/app/admin/(protected)/workflow-actions";

/**
 * Legal-review panel shown on every admin edit/detail page.
 *
 * Buttons are shown according to the signed-in role and current status,
 * but the API is the authority: it re-checks role and state for every
 * action (see apps/api/src/modules/workflow).
 */
export type WorkflowContentType = "articles" | "judgments" | "acts" | "legal-terms";

export type WorkflowItem = {
  _id: string;
  status: string;
  contentVersion?: number;
  approval?: {
    contentVersion: number;
    approvedAt: string;
  };
  lastReview?: {
    decision: "approved" | "rejected";
    reason?: string;
    decidedAt: string;
  };
  submittedForReviewAt?: string;
};

type ReviewHistoryEntry = {
  _id: string;
  decision: "approved" | "rejected";
  contentVersion: number;
  reason?: string;
  createdAt: string;
  reviewer?: { name?: string; email?: string } | null;
};

const NOTICES: Record<string, string> = {
  submit: "Submitted for legal review.",
  approve: "Approved. An editor or administrator can now publish this version.",
  reject: "Rejected. The reason has been recorded.",
  publish: "Published.",
  unpublish: "Unpublished.",
  archive: "Archived.",
  restore: "Restored to draft. It needs legal review before publication.",
};

function formatDateTime(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function ActionButton({
  label,
  tone = "primary",
}: {
  label: string;
  tone?: "primary" | "secondary" | "danger";
}) {
  const styles = {
    primary: "bg-legal-navy text-white hover:opacity-90",
    secondary: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
    danger: "bg-red-600 text-white hover:bg-red-700",
  }[tone];

  return (
    <button
      type="submit"
      className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${styles}`}
    >
      {label}
    </button>
  );
}

export async function WorkflowPanel({
  contentType,
  item,
  role,
  returnTo,
  notice,
}: {
  contentType: WorkflowContentType;
  item: WorkflowItem;
  role: AdminRole | "author";
  returnTo: string;
  /** Value of the `workflow` search param after an action. */
  notice?: string;
}) {
  const version = item.contentVersion ?? 1;
  const status = item.status;
  const canManage = role === "admin" || role === "editor";
  const canSubmit = canManage || role === "author";
  const isReviewer = role === "reviewer";

  const history = await adminApi<ReviewHistoryEntry[]>(
    `/admin/${contentType}/${item._id}/reviews`,
  );
  const reviews = history.ok && Array.isArray(history.data) ? history.data : [];

  const hidden = (action: string) => (
    <>
      <input type="hidden" name="contentType" value={contentType} />
      <input type="hidden" name="id" value={item._id} />
      <input type="hidden" name="action" value={action} />
      <input type="hidden" name="contentVersion" value={version} />
      <input type="hidden" name="returnTo" value={returnTo} />
    </>
  );

  return (
    <section
      aria-labelledby="legal-review-heading"
      className="rounded-2xl border border-legal-border bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="legal-review-heading" className="text-lg font-bold text-legal-navy">
            Legal review
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Content version {version}. Publication requires the legal reviewer&apos;s
            approval of the current version.
          </p>
        </div>
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${statusBadgeClass(status)}`}
        >
          {statusLabel(status)}
        </span>
      </div>

      {notice && NOTICES[notice] && (
        <p
          role="status"
          className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {NOTICES[notice]}
        </p>
      )}

      <div className="mt-4 space-y-2 text-sm text-slate-700">
        {status === "draft" && (
          <p>Draft. Submit it for legal review when it is ready.</p>
        )}
        {status === "in_review" && (
          <p>
            Waiting for the legal reviewer
            {item.submittedForReviewAt
              ? ` (submitted ${formatDateTime(item.submittedForReviewAt)})`
              : ""}
            . Edits to legal content during review create a new version that the
            reviewer must approve.
          </p>
        )}
        {status === "approved" && item.approval && (
          <p>
            Approved for version {item.approval.contentVersion} on{" "}
            {formatDateTime(item.approval.approvedAt)}. Changing legal content now
            withdraws this approval.
          </p>
        )}
        {status === "published" && (
          <p>
            Live. Legal content cannot be changed while published; presentation fields
            (SEO, tags, slug) can still be edited. Unpublish to revise legal content.
          </p>
        )}
        {status === "rejected" && item.lastReview?.decision === "rejected" && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">
            <p className="font-semibold">Rejected by the legal reviewer</p>
            {item.lastReview.reason && (
              <p className="mt-1 whitespace-pre-line">{item.lastReview.reason}</p>
            )}
            <p className="mt-2 text-xs">
              Revise the content and submit it again. It cannot be published without a
              new approval.
            </p>
          </div>
        )}
        {status === "archived" && (
          <p>Archived. Restoring returns it to draft for a fresh legal review.</p>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-start gap-3">
        {canSubmit && ["draft", "rejected"].includes(status) && (
          <form action={workflowAction}>
            {hidden("submit")}
            <ActionButton label="Submit for legal review" />
          </form>
        )}

        {canManage && status === "approved" && (
          <form action={workflowAction}>
            {hidden("publish")}
            <ActionButton label="Publish approved version" />
          </form>
        )}

        {canManage && status === "published" && (
          <form action={workflowAction}>
            {hidden("unpublish")}
            <ActionButton label="Unpublish" tone="secondary" />
          </form>
        )}

        {canManage && status !== "archived" && (
          <form action={workflowAction}>
            {hidden("archive")}
            <ActionButton label="Archive" tone="secondary" />
          </form>
        )}

        {canManage && status === "archived" && (
          <form action={workflowAction}>
            {hidden("restore")}
            <ActionButton label="Restore to draft" tone="secondary" />
          </form>
        )}
      </div>

      {isReviewer && status === "in_review" && (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <form
            action={workflowAction}
            className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4"
          >
            {hidden("approve")}
            <label htmlFor="approve-note" className="text-sm font-semibold text-slate-800">
              Approve version {version}
            </label>
            <textarea
              id="approve-note"
              name="note"
              rows={3}
              maxLength={2000}
              placeholder="Optional review note"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="mt-3">
              <ActionButton label="Approve" />
            </div>
          </form>

          <form
            action={workflowAction}
            className="rounded-xl border border-red-200 bg-red-50/50 p-4"
          >
            {hidden("reject")}
            <label htmlFor="reject-reason" className="text-sm font-semibold text-slate-800">
              Reject version {version}
            </label>
            <textarea
              id="reject-reason"
              name="reason"
              rows={3}
              required
              minLength={10}
              maxLength={2000}
              placeholder="Reason for rejection (required)"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="mt-3">
              <ActionButton label="Reject" tone="danger" />
            </div>
          </form>
        </div>
      )}

      {reviews.length > 0 && (
        <div className="mt-6 border-t border-slate-100 pt-4">
          <h3 className="text-sm font-semibold text-slate-800">Review history</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {reviews.map((review) => (
              <li key={review._id} className="rounded-lg bg-slate-50 px-3 py-2">
                <span
                  className={
                    review.decision === "approved"
                      ? "font-semibold text-emerald-700"
                      : "font-semibold text-red-700"
                  }
                >
                  {review.decision === "approved" ? "Approved" : "Rejected"}
                </span>{" "}
                version {review.contentVersion} by{" "}
                {review.reviewer?.name ?? review.reviewer?.email ?? "reviewer"} on{" "}
                {formatDateTime(review.createdAt)}
                {review.reason && (
                  <p className="mt-1 whitespace-pre-line text-slate-600">{review.reason}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
