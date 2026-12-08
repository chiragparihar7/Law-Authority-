
import Link from "next/link";
import { notFound } from "next/navigation";
import { apiGet } from "@/lib/api";

type LegalTerm = {
  _id: string;
  term: string;
  slug: string;
  definition: string;
  language?: string;
  sourceUrl?: string;
  status?: "draft" | "published" | "archived";
};

type LegalTermResponse =
  | LegalTerm
  | { term: LegalTerm }
  | { data: LegalTerm | { term: LegalTerm } };

function getLegalTerm(response: LegalTermResponse): LegalTerm {
  let result: any = response;

  if (result?.data) result = result.data;
  if (result?.term && typeof result.term === "object") {
    result = result.term;
  }

  return result as LegalTerm;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  try {
    const response = await apiGet<LegalTermResponse>(
      `/content/legal-terms/${encodeURIComponent(slug)}`,
    );
    const term = getLegalTerm(response);

    return {
      title: `${term.term} - Legal Dictionary | LawAuthority`,
      description: term.definition.slice(0, 155),
      alternates: {
        canonical: `/legal-dictionary/${term.slug}`,
      },
    };
  } catch {
    return { title: "Legal Term | LawAuthority" };
  }
}

export default async function LegalTermDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let term: LegalTerm;

  try {
    const response = await apiGet<LegalTermResponse>(
      `/content/legal-terms/${encodeURIComponent(slug)}`,
    );

    term = getLegalTerm(response);
  } catch {
    notFound();
  }

  if (!term || !term.term || !term.definition) {
    notFound();
  }

  return (
    <main className="min-h-[65vh] bg-slate-50 px-5 py-12">
      <article className="mx-auto max-w-4xl">
        <nav
          aria-label="Breadcrumb"
          className="mb-8 text-sm text-slate-500"
        >
          <Link
            href="/"
            className="transition hover:text-sky-700"
          >
            Home
          </Link>
          <span className="mx-2">/</span>
          <Link
            href="/legal-dictionary"
            className="transition hover:text-sky-700"
          >
            Legal Dictionary
          </Link>
          <span className="mx-2">/</span>
          <span className="text-slate-700">{term.term}</span>
        </nav>

        <header className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-700">
            Plain-language legal reference
          </p>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {term.term}
          </h1>

          {term.language && (
            <p className="mt-3 text-sm text-slate-500">
              Language: {term.language.toUpperCase()}
            </p>
          )}

          <div className="my-7 border-t border-slate-200" />

          <section aria-labelledby="definition-heading">
            <h2
              id="definition-heading"
              className="mb-3 text-lg font-bold text-slate-900"
            >
              Definition
            </h2>

            <p className="whitespace-pre-line text-base leading-8 text-slate-700">
              {term.definition}
            </p>
          </section>

          {term.sourceUrl && (
            <div className="mt-8 rounded-xl bg-slate-50 p-5">
              <h2 className="font-bold text-slate-900">
                Source and further reading
              </h2>

              <a
                href={term.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex break-all text-sm font-semibold text-sky-700 underline underline-offset-4 hover:text-sky-900"
              >
                View source
                <span className="ml-2" aria-hidden="true">
                  ↗
                </span>
              </a>
            </div>
          )}

          <p className="mt-8 text-sm leading-6 text-slate-500">
            This definition is provided for general legal information
            and educational purposes. It is not a substitute for
            professional legal advice. Refer to the applicable law and
            authoritative sources for your specific circumstances.
          </p>
        </header>

        <div className="mt-8">
          <Link
            href="/legal-dictionary"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
          >
            <span aria-hidden="true">←</span>
            Back to Legal Dictionary
          </Link>
        </div>
      </article>
    </main>
  );
}
