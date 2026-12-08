
  import Link from "next/link";
  import { apiGet } from "@/lib/api";
  import type { ArticleSummary } from "@/types/content";
  import { SectionTitle } from "@/components/SectionTitle";

  export const metadata = {
    title: "Legal Articles & Guides | LawAuthority",
    description:
      "Explore legal articles, practical guides, and educational explainers covering property law, civil matters, legal procedures, and more.",
    alternates: {
      canonical: "/articles",
    },
  };

  export const dynamic = "force-dynamic";

  function formatPublishedDate(date?: string) {
    if (!date) return null;

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return null;
    }

    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(parsedDate);
  }

  function BookOpenIcon({ className = "h-5 w-5" }: { className?: string }) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        className={className}
      >
        <path
          d="M12 7.5C10.3 5.8 7.3 5 3.5 5v13c3.8 0 6.8.8 8.5 2.5m0-13c1.7-1.7 4.7-2.5 8.5-2.5v13c-3.8 0-6.8.8-8.5 2.5m0-13v13"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  function ArrowRightIcon() {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
      >
        <path
          d="M5 12h14m-6-6 6 6-6 6"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  function ScaleIcon() {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        fill="none"
        className="h-full w-full"
      >
        <g
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M50 13v70M30 85h40M38 85h24M50 13l-5 8h10l-5-8Z" />
          <path d="M20 29h60M50 21 20 29m30-8 30 8" />
          <path d="m20 29-13 27h26L20 29Zm60 0L67 56h26L80 29Z" />
          <path d="M7 56c2 8 24 8 26 0m34 0c2 8 24 8 26 0" />
          <circle cx="50" cy="13" r="3" />
        </g>
      </svg>
    );
  }

  export default async function ArticlesPage() {
    let articles: ArticleSummary[] = [];
    let unavailable = false;

    try {
      articles = await apiGet<ArticleSummary[]>(
        "/articles?limit=12&page=1",
      );
    } catch (error) {
      console.error("Failed to fetch public articles:", error);
      unavailable = true;
    }

    return (
      <main className="min-h-screen bg-[#faf8f3] pb-16">
        {/* Hero */}
        <section className="relative isolate overflow-hidden bg-legal-navy text-white">
          {/* Decorative background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div className="absolute -right-24 -top-32 h-96 w-96 rounded-full border border-white/[0.08]" />
            <div className="absolute -right-12 -top-20 h-72 w-72 rounded-full border border-white/[0.08]" />
            <div className="absolute -bottom-48 left-[40%] h-96 w-96 rounded-full border border-white/[0.06]" />
            <div className="absolute inset-0 bg-gradient-to-br from-legal-navy via-legal-navy to-[#183653]" />
            <div className="absolute inset-0 opacity-[0.045] [background-image:linear-gradient(rgba(255,255,255,0.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.5)_1px,transparent_1px)] [background-size:48px_48px]" />
          </div>

          <div className="container-page relative grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-[1fr_260px] lg:gap-16 lg:py-24">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-legal-gold/40 bg-white/[0.05] px-4 py-2">
                <BookOpenIcon className="h-4 w-4 text-legal-gold" />
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-legal-gold">
                  LawAuthority Knowledge Centre
                </span>
              </div>

              <h1 className="mt-7 max-w-3xl text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
                Understand the law.
                <span className="mt-2 block font-semibold text-legal-gold">
                  Make informed decisions.
                </span>
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
                Explore practical legal guides, clear explanations, and
                educational articles designed to make legal information
                easier to understand.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#article-library"
                  className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-lg bg-legal-gold px-6 py-3 text-sm font-bold text-legal-navy transition-colors hover:bg-[#ddbd7c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-legal-navy"
                >
                  Explore articles
                  <ArrowRightIcon />
                </a>

                <span className="text-sm text-slate-300">
                  Clear information. Better understanding.
                </span>
              </div>

              <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 border-t border-white/10 pt-6 text-sm text-slate-300">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-legal-gold" />
                  Educational legal resources
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-legal-gold" />
                  Practical explanations
                </div>
              </div>
            </div>

            {/* Decorative legal illustration */}
            <div
              aria-hidden="true"
              className="relative mx-auto hidden aspect-square w-full max-w-[230px] items-center justify-center lg:flex"
            >
              <div className="absolute inset-0 rounded-full border border-legal-gold/20" />
              <div className="absolute inset-5 rounded-full border border-legal-gold/30" />
              <div className="absolute inset-10 rounded-full border border-white/10" />

              <div className="relative z-10 flex h-28 w-28 items-center justify-center rounded-2xl border border-legal-gold/40 bg-white/[0.04] p-5 text-legal-gold shadow-2xl">
                <ScaleIcon />
              </div>

              <span className="absolute left-3 top-10 h-2 w-2 rounded-full bg-legal-gold" />
              <span className="absolute bottom-8 right-5 h-2 w-2 rounded-full bg-legal-gold" />
            </div>
          </div>
        </section>

        {/* Article library */}
        <section
          id="article-library"
          className="container-page scroll-mt-8 pt-14 sm:pt-16"
        >
          <div className="flex flex-col gap-6 border-b border-[#e5dfd2] pb-8 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <SectionTitle
                eyebrow="Knowledge library"
                title="Legal articles & guides"
                description="Build your understanding of legal concepts, documentation, procedures, and important legal developments."
              />
            </div>

            {!unavailable && articles.length > 0 && (
              <div className="flex shrink-0 items-center gap-3 self-start rounded-xl border border-[#e5dfd2] bg-white px-4 py-3 sm:self-auto">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-legal-navy text-legal-gold">
                  <BookOpenIcon />
                </span>
                <div>
                  <p className="text-2xl font-extrabold leading-none text-legal-navy">
                    {articles.length}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {articles.length === 1 ? "Article" : "Articles"} available
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* API failure */}
          {unavailable && (
            <div
              role="alert"
              className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6 sm:p-8"
            >
              <div className="flex gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                  <BookOpenIcon className="h-5 w-5" />
                </span>

                <div>
                  <h2 className="text-lg font-bold text-amber-950">
                    Articles are temporarily unavailable
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-amber-900">
                    We could not retrieve the article library right now.
                    Please try again shortly.
                  </p>

                  <a
                    href="/articles"
                    className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-amber-950 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-800"
                  >
                    Try again
                    <ArrowRightIcon />
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Empty library */}
          {!unavailable && articles.length === 0 && (
            <div className="mt-8 rounded-2xl border border-dashed border-[#d8cfbe] bg-white px-6 py-14 text-center sm:px-12">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-legal-navy text-legal-gold">
                <BookOpenIcon className="h-8 w-8" />
              </div>

              <h2 className="mt-6 text-2xl font-extrabold text-legal-navy">
                New legal insights are on the way
              </h2>

              <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-slate-600">
                Our knowledge library will feature educational articles
                and practical legal explanations as new content is
                published.
              </p>
            </div>
          )}

          {/* Article cards */}
          {!unavailable && articles.length > 0 && (
            <>
              <div className="mb-6 mt-8 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm leading-6 text-slate-600">
                  Explore our latest published legal resources.
                </p>

                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                  Latest resources
                </p>
              </div>

              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {articles.map((article, index) => {
                  const publishedDate = formatPublishedDate(
                    article.publishedAt,
                  );

                  return (
                    <article
                      key={article._id}
                      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#e5dfd2] bg-white shadow-[0_4px_20px_rgba(14,34,56,0.035)] transition duration-300 hover:-translate-y-1 hover:border-legal-gold/60 hover:shadow-[0_16px_36px_rgba(14,34,56,0.09)]"
                    >
                      {/* Card top accent */}
                      <div className="h-1 w-full bg-gradient-to-r from-legal-navy via-legal-gold to-legal-gold/30" />

                      <div className="flex flex-1 flex-col p-6 sm:p-7">
                        <div className="flex items-start justify-between gap-3">
                          <span className="inline-flex max-w-full items-center gap-2 rounded-md bg-[#f3f0e8] px-3 py-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-legal-navy">
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-legal-gold" />
                            <span className="truncate">
                              {article.category?.name ?? "Legal guide"}
                            </span>
                          </span>

                          <span className="shrink-0 pt-1 text-xs font-semibold tabular-nums text-slate-400">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                        </div>

                        <h2 className="mt-6 text-xl font-extrabold leading-snug tracking-tight text-legal-navy transition-colors duration-200 group-hover:text-[#31516d] sm:text-[1.35rem]">
                          {article.title}
                        </h2>

                        <p className="mt-4 flex-1 text-sm leading-7 text-slate-600">
                          {article.excerpt}
                        </p>

                        {article.tags?.length > 0 && (
                          <div className="mt-5 flex flex-wrap gap-2">
                            {article.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="rounded-md border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-600"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#eee9df] pt-5">
                          <div className="min-w-0">
                            {publishedDate ? (
                              <>
                                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                                  Published
                                </p>
                                <time
                                  dateTime={article.publishedAt}
                                  className="mt-1 block text-xs font-semibold text-slate-600"
                                >
                                  {publishedDate}
                                </time>
                              </>
                            ) : (
                              <p className="text-xs font-medium text-slate-500">
                                Legal knowledge & insights
                              </p>
                            )}
                          </div>

                          <Link
                            href={`/articles/${encodeURIComponent(article.slug)}`}
                            aria-label={`Read article: ${article.title}`}
                            className="group/link inline-flex min-h-10 items-center gap-2 rounded-lg px-2 py-2 text-sm font-extrabold text-legal-navy transition-colors hover:text-[#9b7938] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-legal-gold focus-visible:ring-offset-2"
                          >
                            Read article
                            <ArrowRightIcon />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {/* Editorial note */}
        <section className="container-page mt-14 sm:mt-16">
          <div className="relative overflow-hidden rounded-2xl border border-[#e5dfd2] bg-white p-6 sm:p-8 lg:p-9">
            <div
              aria-hidden="true"
              className="absolute right-0 top-0 h-40 w-40 translate-x-1/3 -translate-y-1/3 rounded-full border border-legal-gold/20"
            />
            <div
              aria-hidden="true"
              className="absolute right-5 top-5 h-28 w-28 rounded-full border border-legal-gold/15"
            />

            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-legal-navy text-legal-gold">
                <ScaleIcon />
              </div>

              <div className="max-w-4xl">
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#9b7938]">
                  Important information
                </p>

                <h2 className="mt-2 text-lg font-extrabold text-legal-navy">
                  Educational content, not legal advice
                </h2>

                <p className="mt-3 text-sm leading-7 text-slate-600">
                  LawAuthority provides legal articles and explanations
                  for general educational and informational purposes.
                  Laws, regulations, and judicial interpretations may
                  change. Always verify the applicable law and consult
                  a qualified legal professional about your specific
                  circumstances. Reading an article does not create an
                  advocate-client relationship.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }
