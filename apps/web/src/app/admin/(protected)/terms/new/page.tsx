
import Link from "next/link";
import { createLegalTermAction } from "../actions";

type PageProps = {
  searchParams: Promise<{ error?: string }>;
};

const inputClass =
  "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-legal-gold focus:ring-2 focus:ring-legal-gold/20";

const labelClass = "block text-sm font-medium text-legal-navy";

export default async function NewLegalTermPage({
  searchParams,
}: PageProps) {
  const params = await searchParams;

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
            Create legal term
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Add a clear definition, a reliable source, and publication details.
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

      <form action={createLegalTermAction} className="space-y-6">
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
                minLength={1}
                maxLength={120}
                placeholder="e.g. Bail"
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Slug
              <input
                name="slug"
                maxLength={260}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                title="Use lowercase letters, numbers and hyphens."
                placeholder="bail"
                className={inputClass}
              />
              <span className="mt-1 block text-xs font-normal text-slate-500">
                Leave blank to generate a slug from the term.
              </span>
            </label>

            <label className={labelClass}>
              Language *
              <select
                name="language"
                defaultValue="en"
                required
                className={inputClass}
              >
                <option value="en">English</option>
                <option value="hi">Hindi</option>
                <option value="gu">Gujarati</option>
              </select>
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

          <label className={`${labelClass} mt-5`}>
            Definition *
            <textarea
              name="definition"
              required
              minLength={1}
              maxLength={5000}
              rows={8}
              placeholder="Explain the legal meaning of this term in clear language."
              className={inputClass}
            />
            <span className="mt-1 block text-xs font-normal text-slate-500">
              Maximum 5,000 characters. Use accurate, verifiable legal
              information.
            </span>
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
              placeholder="https://www.indiacode.nic.in/"
              className={inputClass}
            />
          </label>

          <p className="mt-2 text-xs leading-5 text-slate-500">
            Prefer official legislation, court websites, and other reliable
            legal sources. Verify the source before publishing.
          </p>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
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
            Save legal term
          </button>
        </div>
      </form>
    </div>
  );
}
