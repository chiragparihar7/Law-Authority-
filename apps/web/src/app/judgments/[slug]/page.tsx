
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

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
  status: "draft" | "published" | "archived";
  createdAt?: string;
  updatedAt?: string;
};

type ApiResponse<T> = {
  data?: T;
  error?: {
    message?: string;
  };
  message?: string;
};

type PageProps = {
  params: Promise<{ slug: string }>;
};

const API_URL =
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:5000/api/v1";

async function getJudgment(slug: string): Promise<Judgment | null> {
  try {
    const response = await fetch(
      `${API_URL}/content/judgments/${encodeURIComponent(slug)}`,
      { cache: "no-store" },
    );

    if (response.status === 404) return null;

    if (!response.ok) {
      throw new Error(`Judgment API returned ${response.status}`);
    }

    const json = (await response.json()) as ApiResponse<
      Judgment | { judgment: Judgment }
    >;

    const result = json.data;

    if (!result) {
      throw new Error(json.error?.message ?? "Judgment data is missing.");
    }

    // Supports either { data: judgment } or { data: { judgment } }.
    const judgment =
      "judgment" in result ? result.judgment : result;

    if (!judgment || judgment.status !== "published") {
      return null;
    }

    return judgment;
  } catch (error) {
    console.error("Failed to load public judgment:", error);
    throw error;
  }
}

function formatDate(value?: string) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const judgment = await getJudgment(slug);

    if (!judgment) {
      return { title: "Judgment Not Found | LawAuthority" };
    }

    return {
      title: `${judgment.title} | LawAuthority`,
      description:
        judgment.summary?.slice(0, 155) ||
        `${judgment.title} — court details, citations, decision date and source.`,
      alternates: {
        canonical: `/judgments/${judgment.slug}`,
      },
    };
  } catch {
    return { title: "Judgment | LawAuthority" };
  }
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  if (!value) return null;

  return (
    <div className="border-b border-slate-100 py-3 last:border-0">
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm leading-6 text-legal-navy">
        {value}
      </dd>
    </div>
  );
}

export default async function JudgmentDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const judgment = await getJudgment(slug);

  if (!judgment) notFound();

  const decisionDate = formatDate(judgment.decisionDate);

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-7 text-sm text-slate-500"
        >
          <Link
            href="/"
            className="hover:text-legal-navy"
          >
            Home
          </Link>
          <span className="mx-2">/</span>
          <Link
            href="/judgments"
            className="hover:text-legal-navy"
          >
            Judgments
          </Link>
          <span className="mx-2">/</span>
          <span className="text-legal-navy">
            Case details
          </span>
        </nav>

        <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">
            Case law library
          </p>

          <h1 className="mt-3 text-3xl font-bold leading-tight text-legal-navy sm:text-4xl">
            {judgment.title}
          </h1>

          <p className="mt-4 text-base font-medium text-slate-700">
            {judgment.court}
          </p>

          {judgment.citation && (
            <p className="mt-1 text-sm text-slate-500">
              Citation: {judgment.citation}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            {judgment.caseNumber && (
              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
                Case No. {judgment.caseNumber}
              </span>
            )}

            {decisionDate && (
              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
                Decided {decisionDate}
              </span>
            )}
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href={judgment.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-lg bg-legal-navy px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
            >
              View original source ↗
            </a>

            <Link
              href="/judgments"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              ← All judgments
            </Link>
          </div>
        </header>

        <div className="mt-7 grid gap-7 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-7">
            {judgment.summary && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-xl font-bold text-legal-navy">
                  Case summary
                </h2>

                <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-700 sm:text-base">
                  {judgment.summary}
                </p>
              </section>
            )}

            {judgment.judgmentText && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-xl font-bold text-legal-navy">
                  Judgment text
                </h2>

                <div className="mt-5 whitespace-pre-wrap break-words text-sm leading-8 text-slate-700 sm:text-base">
                  {judgment.judgmentText}
                </div>
              </section>
            )}

            {!judgment.summary && !judgment.judgmentText && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-lg font-bold text-legal-navy">
                  Judgment content unavailable
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  A summary or full judgment text has not been added yet.
                  Please consult the original source.
                </p>
              </section>
            )}

            <p className="text-xs leading-5 text-slate-500">
              Verify the original court document before relying on this
              material. Summaries are provided for informational purposes
              and do not replace legal advice.
            </p>
          </div>

          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-legal-navy">
              Case information
            </h2>

            <dl className="mt-4">
              <DetailItem
                label="Court"
                value={judgment.court}
              />
              <DetailItem
                label="Case number"
                value={judgment.caseNumber}
              />
              <DetailItem
                label="Citation"
                value={judgment.citation}
              />
              <DetailItem
                label="Neutral citation"
                value={judgment.neutralCitation}
              />
              <DetailItem
                label="Decision date"
                value={decisionDate}
              />
            </dl>

            {judgment.bench && judgment.bench.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-5">
                <h3 className="text-sm font-semibold text-legal-navy">
                  Bench members
                </h3>

                <ul className="mt-3 space-y-2">
                  {judgment.bench.map((judge) => (
                    <li
                      key={judge}
                      className="text-sm leading-6 text-slate-600"
                    >
                      {judge}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <a
              href={judgment.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 block break-all text-sm font-semibold text-sky-700 underline underline-offset-4"
            >
              Open original judgment ↗
            </a>
          </aside>
        </div>
      </div>
    </main>
  );
}
