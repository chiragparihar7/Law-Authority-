
import Link from "next/link";
import { apiGet } from "@/lib/api";
import type { JudgmentSummary } from "@/types/content";
import { SectionTitle } from "@/components/SectionTitle";

export const metadata = {
  title: "Judgments and Case Law | LawAuthority",
  description:
    "Explore Indian court judgments, case summaries, citations, decision dates and original legal sources.",
};

export default async function JudgmentsPage() {
  let items: JudgmentSummary[] = [];
  let unavailable = false;

  try {
    items = await apiGet<JudgmentSummary[]>(
      "/content/judgments?limit=30&page=1",
    );
  } catch (error) {
    console.error("Failed to load public judgments:", error);
    unavailable = true;
  }

  return (
    <main className="container-page py-12">
      <SectionTitle
        eyebrow="Case law library"
        title="Judgments"
        description="Review case summaries alongside the original judgment or a trusted court source."
      />

      {unavailable && (
        <p
          role="alert"
          className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          Unable to load judgments. Check that the backend is running and the
          public judgments API endpoint is configured correctly.
        </p>
      )}

      {!unavailable && items.length === 0 && (
        <p className="mt-8 rounded-xl border border-legal-border bg-white p-8 text-slate-600">
          No published judgments are available yet.
        </p>
      )}

      <div className="mt-8 grid gap-5">
        {items.map((judgment) => (
          <article
            key={judgment._id}
            className="rounded-xl border border-legal-border bg-white p-6 transition-shadow hover:shadow-md sm:p-7"
          >
            <p className="text-xs font-bold uppercase tracking-wide text-legal-blue">
              {judgment.court}
            </p>

            <h2 className="mt-2 text-xl font-bold text-legal-navy">
              <Link
                href={`/judgments/${judgment.slug}`}
                className="hover:text-legal-blue focus:outline-none focus:ring-2 focus:ring-legal-blue"
              >
                {judgment.title}
              </Link>
            </h2>

            {judgment.citation && (
              <p className="mt-2 text-sm text-slate-500">
                {judgment.citation}
              </p>
            )}

            {judgment.summary && (
              <p className="mt-3 leading-7 text-slate-600">
                {judgment.summary}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                href={`/judgments/${judgment.slug}`}
                className="inline-flex items-center gap-2 text-sm font-bold text-legal-blue hover:underline"
              >
                View judgment details
                <span aria-hidden="true">→</span>
              </Link>

              {judgment.sourceUrl && (
                <a
                  className="inline-flex items-center gap-1 text-sm font-bold text-legal-blue hover:underline"
                  href={judgment.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Read original source
                  <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
