
import Link from "next/link";
import { apiGet } from "@/lib/api";
import type { LegalTerm } from "@/types/content";
import { SectionTitle } from "@/components/SectionTitle";

export const metadata = {
  title: "Legal Dictionary | LawAuthority",
  description:
    "Explore legal terms and plain-language definitions with source references on LawAuthority.",
  alternates: {
    canonical: "/legal-dictionary",
  },
};

export default async function DictionaryPage() {
  let terms: LegalTerm[] = [];
  let unavailable = false;

  try {
    terms = await apiGet<LegalTerm[]>(
      "/legal-terms?limit=50&page=1",
    );
  } catch (error) {
    console.error("Failed to load legal dictionary:", error);
    unavailable = true;
  }

  return (
    <main className="container-page py-12">
      <SectionTitle
        eyebrow="Plain-language reference"
        title="Legal dictionary"
        description="Explore legal terminology with definitions that should be reviewed and supported by reliable sources."
      />

      {unavailable && (
        <p
          role="alert"
          className="mt-8 rounded-xl bg-amber-50 p-4 text-sm text-amber-900"
        >
          The legal dictionary is temporarily unavailable. Please try
          again later.
        </p>
      )}

      {!unavailable && terms.length === 0 && (
        <p className="mt-8 rounded-xl border border-legal-border bg-white p-8 text-slate-600">
          No published terms are available yet.
        </p>
      )}

      {!unavailable && terms.length > 0 && (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {terms.map((t) => (
            <article
              key={t._id}
              className="rounded-xl border border-legal-border bg-white p-5 transition hover:border-legal-blue/40 hover:shadow-sm"
            >
              <h2 className="text-lg font-bold text-legal-navy">
                <Link
                  href={`/legal-dictionary/${encodeURIComponent(t.slug)}`}
                  className="transition hover:text-legal-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-legal-blue"
                >
                  {t.term}
                </Link>
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                {t.definition}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link
                  href={`/legal-dictionary/${encodeURIComponent(t.slug)}`}
                  className="text-sm font-bold text-legal-blue hover:underline"
                >
                  Read full definition →
                </Link>

                {t.sourceUrl && (
                  <a
                    href={t.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-legal-blue hover:underline"
                  >
                    Source ↗
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
