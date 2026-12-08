
import Link from "next/link";
import { notFound } from "next/navigation";
import { adminApi } from "@/lib/admin-api";
import { updateJudgmentAction } from "../actions";
import { DeleteJudgmentForm } from "../DeleteJudgmentForm";
import { WorkflowPanel, type WorkflowItem } from "@/components/admin/WorkflowPanel";
import { requireAdmin } from "@/lib/admin-auth";

type Judgment = {
  _id: string;
  title: string;
  slug: string;
  court: string;
  caseNumber?: string;
  citation?: string;
  neutralCitation?: string;
  decisionDate?: string;
  bench?: string[];
  summary?: string;
  judgmentText?: string;
  sourceUrl: string;
} & WorkflowItem;

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; workflow?: string; saved?: string }>;
};

const inputClass =
  "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-legal-gold focus:ring-2 focus:ring-legal-gold/20";

const labelClass = "block text-sm font-medium text-legal-navy";

function toDateInput(value?: string) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toISOString().slice(0, 10);
}

export default async function EditJudgmentPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const query = await searchParams;
  const admin = await requireAdmin();

  if (!/^[a-f\d]{24}$/i.test(id)) {
    notFound();
  }

  const result = await adminApi<Judgment>(
    `/admin/judgments/${id}`,
  );

  if (result.status === 404) {
    notFound();
  }

  if (!result.ok || !result.data) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-white p-6">
        <h1 className="text-xl font-bold text-legal-navy">
          Unable to load judgment
        </h1>
        <p className="mt-2 text-sm text-red-700">
          {result.message ?? "Check your session and API server, then try again."}
        </p>
        <Link
          href="/admin/judgments"
          className="mt-5 inline-block text-sm font-semibold text-legal-navy underline"
        >
          Back to judgments
        </Link>
      </div>
    );
  }

  const judgment = result.data;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <Link
          href="/admin/judgments"
          className="text-sm font-medium text-slate-600 hover:text-legal-navy"
        >
          ← Back to judgments
        </Link>

        <div className="mt-5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">
            Content management
          </p>
          <h1 className="mt-2 text-3xl font-bold text-legal-navy">
            Edit judgment
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Update the judgment information and save your changes.
          </p>
        </div>
      </div>

      {query.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {query.error}
        </div>
      )}

      {query.saved && !query.error && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          Changes saved.
        </div>
      )}

      <WorkflowPanel
        contentType="judgments"
        item={judgment}
        role={admin.role}
        returnTo={`/admin/judgments/${judgment._id}`}
        notice={query.workflow}
      />

      <form action={updateJudgmentAction} className="space-y-6">
        <input type="hidden" name="id" value={judgment._id} />

        <section className="rounded-xl border border-legal-border bg-white p-5 sm:p-7">
          <h2 className="text-lg font-semibold text-legal-navy">
            Basic information
          </h2>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <label className={labelClass}>
              Judgment title *
              <input
                name="title"
                required
                minLength={5}
                maxLength={240}
                defaultValue={judgment.title}
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Slug
              <input
                name="slug"
                defaultValue={judgment.slug}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                title="Use lowercase letters, numbers and hyphens."
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Court *
              <input
                name="court"
                required
                minLength={2}
                maxLength={200}
                defaultValue={judgment.court}
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Case number
              <input
                name="caseNumber"
                defaultValue={judgment.caseNumber ?? ""}
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Citation
              <input
                name="citation"
                defaultValue={judgment.citation ?? ""}
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Neutral citation
              <input
                name="neutralCitation"
                defaultValue={judgment.neutralCitation ?? ""}
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Decision date
              <input
                name="decisionDate"
                type="date"
                defaultValue={toDateInput(judgment.decisionDate)}
                className={inputClass}
              />
            </label>

          </div>
        </section>

        <section className="rounded-xl border border-legal-border bg-white p-5 sm:p-7">
          <h2 className="text-lg font-semibold text-legal-navy">
            Bench and judgment content
          </h2>

          <div className="mt-5 space-y-5">
            <label className={labelClass}>
              Bench members
              <textarea
                name="bench"
                rows={3}
                defaultValue={(judgment.bench ?? []).join("\n")}
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Summary
              <textarea
                name="summary"
                rows={5}
                maxLength={3000}
                defaultValue={judgment.summary ?? ""}
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Full judgment text
              <textarea
                name="judgmentText"
                rows={12}
                defaultValue={judgment.judgmentText ?? ""}
                className={inputClass}
              />
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-legal-border bg-white p-5 sm:p-7">
          <h2 className="text-lg font-semibold text-legal-navy">
            Original source
          </h2>

          <label className={`${labelClass} mt-5`}>
            Source URL *
            <input
              name="sourceUrl"
              type="url"
              required
              defaultValue={judgment.sourceUrl}
              className={inputClass}
            />
          </label>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <DeleteJudgmentForm id={judgment._id} />

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/admin/judgments"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>

            <button
              type="submit"
              className="rounded-lg bg-legal-navy px-6 py-3 text-sm font-semibold text-white hover:opacity-90"
            >
              Save changes
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
