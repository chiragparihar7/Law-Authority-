
import Link from "next/link";
import { notFound } from "next/navigation";
import { adminApi } from "@/lib/admin-api";
import {
  deleteLegalTermAction,
  updateLegalTermAction,
} from "../actions";
import { WorkflowPanel, type WorkflowItem } from "@/components/admin/WorkflowPanel";
import { requireAdmin } from "@/lib/admin-auth";

type LegalTerm = {
  _id: string;
  term: string;
  slug: string;
  definition: string;
  language?: string;
  sourceUrl?: string;
  createdAt?: string;
  updatedAt?: string;
} & WorkflowItem;

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; workflow?: string; saved?: string }>;
};

const inputClass =
  "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-legal-gold focus:ring-2 focus:ring-legal-gold/20";

const labelClass = "block text-sm font-medium text-legal-navy";

export default async function EditLegalTermPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const query = await searchParams;
  const admin = await requireAdmin();

  if (!/^[a-f\d]{24}$/i.test(id)) {
    notFound();
  }

  const result = await adminApi<LegalTerm>(`/admin/legal-terms/${id}`);

  if (result.status === 404) {
    notFound();
  }

  if (!result.ok || !result.data) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-white p-6">
        <h1 className="text-xl font-bold text-legal-navy">
          Unable to load legal term
        </h1>
        <p className="mt-2 text-sm text-red-700">
          {result.message ??
            "Check your admin session and API server, then try again."}
        </p>
        <Link
          href="/admin/terms"
          className="mt-5 inline-block text-sm font-semibold text-legal-navy underline"
        >
          Back to legal dictionary
        </Link>
      </div>
    );
  }

  const term = result.data;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <Link
          href="/admin/terms"
          className="text-sm font-medium text-slate-600 hover:text-legal-navy"
        >
          ← Back to legal dictionary
        </Link>

        <div className="mt-5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">
            Content management
          </p>
          <h1 className="mt-2 text-3xl font-bold text-legal-navy">
            Edit legal term
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Update the definition, source or slug. Publication goes through legal review below.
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
        contentType="legal-terms"
        item={term}
        role={admin.role}
        returnTo={`/admin/terms/${term._id}`}
        notice={query.workflow}
      />

      <form action={updateLegalTermAction} className="space-y-6">
        <input type="hidden" name="id" value={term._id} />

        <section className="rounded-xl border border-legal-border bg-white p-5 sm:p-7">
          <h2 className="text-lg font-semibold text-legal-navy">
            Term information
          </h2>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <label className={labelClass}>
              Legal term *
              <input
                name="term"
                required
                maxLength={120}
                defaultValue={term.term}
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Slug *
              <input
                name="slug"
                required
                maxLength={260}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                defaultValue={term.slug}
                title="Use lowercase letters, numbers and hyphens."
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Language *
              <select
                name="language"
                required
                defaultValue={term.language || "en"}
                className={inputClass}
              >
                <option value="en">English</option>
                <option value="hi">Hindi</option>
                <option value="gu">Gujarati</option>
              </select>
            </label>

          </div>

          <label className={`${labelClass} mt-5`}>
            Definition *
            <textarea
              name="definition"
              required
              maxLength={5000}
              rows={9}
              defaultValue={term.definition}
              className={inputClass}
            />
          </label>
        </section>

        <section className="rounded-xl border border-legal-border bg-white p-5 sm:p-7">
          <h2 className="text-lg font-semibold text-legal-navy">
            Source information
          </h2>

          <label className={`${labelClass} mt-5`}>
            Source URL
            <input
              name="sourceUrl"
              type="url"
              defaultValue={term.sourceUrl ?? ""}
              placeholder="https://www.indiacode.nic.in/"
              className={inputClass}
            />
          </label>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            formAction={deleteLegalTermAction}
            formNoValidate
            className="rounded-lg border border-red-200 px-5 py-3 text-sm font-semibold text-red-700 hover:bg-red-50"
          >
            Delete term
          </button>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/admin/terms"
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
