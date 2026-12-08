
import Link from "next/link";
import { createJudgmentAction } from "../actions";

type PageProps = {
  searchParams: Promise<{ error?: string }>;
};

const inputClass =
  "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-legal-gold focus:ring-2 focus:ring-legal-gold/20";

const labelClass = "block text-sm font-medium text-legal-navy";

export default async function NewJudgmentPage({ searchParams }: PageProps) {
  const params = await searchParams;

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
            Create judgment
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Add verified court information and the original source for this
            judgment.
          </p>
        </div>
      </div>

      {params.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {params.error}
        </div>
      )}

      <form action={createJudgmentAction} className="space-y-6">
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
                placeholder="e.g. ABC v. State of Gujarat"
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Slug
              <input
                name="slug"
                placeholder="abc-v-state-of-gujarat"
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                title="Use lowercase letters, numbers and hyphens."
                className={inputClass}
              />
              <span className="mt-1 block text-xs font-normal text-slate-500">
                Leave blank to generate it from the title.
              </span>
            </label>

            <label className={labelClass}>
              Court *
              <input
                name="court"
                required
                minLength={2}
                maxLength={200}
                placeholder="Supreme Court of India"
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Case number
              <input
                name="caseNumber"
                placeholder="Civil Appeal No. 123 of 2026"
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Citation
              <input
                name="citation"
                placeholder="Official or reported citation"
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Neutral citation
              <input
                name="neutralCitation"
                placeholder="Neutral citation, if available"
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Decision date
              <input
                name="decisionDate"
                type="date"
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Publication status *
              <select
                name="status"
                defaultValue="draft"
                required
                className={inputClass}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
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
                placeholder={"Enter one judge per line, for example:\nJustice A\nJustice B"}
                className={inputClass}
              />
              <span className="mt-1 block text-xs font-normal text-slate-500">
                Enter one judge per line. Comma-separated names are also
                accepted.
              </span>
            </label>

            <label className={labelClass}>
              Summary
              <textarea
                name="summary"
                rows={5}
                maxLength={3000}
                placeholder="Summarize the facts, legal issues and decision."
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Full judgment text
              <textarea
                name="judgmentText"
                rows={12}
                placeholder="Paste the judgment text here. Plain text is supported."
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
              placeholder="https://official-court-website.example/judgment"
              className={inputClass}
            />
          </label>

          <p className="mt-2 text-xs leading-5 text-slate-500">
            Use a verified official court or other reliable legal source.
            Confirm you have the right to reproduce the judgment text.
          </p>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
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
            Save judgment
          </button>
        </div>
      </form>
    </div>
  );
}
