
import Link from "next/link";
import { SectionTitle } from "@/components/SectionTitle";
import { adminApi } from "@/lib/admin-api";
import {
  STATUS_FILTER_OPTIONS,
  statusBadgeClass,
  statusLabel,
  type ContentStatus,
} from "@/lib/content-status";

type ArticleStatus = ContentStatus;

type Article = {
  _id: string;
  title: string;
  slug: string;
  excerpt?: string;
  status: ArticleStatus;
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string;
  author?: {
    name?: string;
    email?: string;
  };
};

type ArticleListResponse = {
  total: number;
  page: number;
  limit: number;
  pages: number;
};

type PageProps = {
  searchParams: Promise<{
    page?: string;
    search?: string;
    status?: string;
    error?: string;
  }>;
};

const statuses = STATUS_FILTER_OPTIONS;

function formatDate(value?: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;

  const parsedPage = Number(params.page ?? 1);
  const pageNumber =
    Number.isFinite(parsedPage) && parsedPage >= 1
      ? Math.floor(parsedPage)
      : 1;

  const search = params.search?.trim() ?? "";

  const status = statuses.some(
    (item) => item.value === params.status,
  )
    ? (params.status ?? "")
    : "";

  const query = new URLSearchParams({
    page: String(pageNumber),
    limit: "10",
  });

  if (search) query.set("search", search);
  if (status) query.set("status", status);

  const result = await adminApi<Article[]>(
    `/admin/articles?${query.toString()}`,
  );

  const articles =
    result.ok && Array.isArray(result.data) ? result.data : [];

  const meta = result.meta as ArticleListResponse | undefined;

  const total = meta?.total ?? articles.length;
  const currentPage = meta?.page ?? pageNumber;
  const totalPages = Math.max(1, meta?.pages ?? 1);

  function pageUrl(nextPage: number) {
    const next = new URLSearchParams();

    if (search) next.set("search", search);
    if (status) next.set("status", status);

    next.set("page", String(nextPage));

    return `/admin/articles?${next.toString()}`;
  }

  return (
    <div className="space-y-8">
      <SectionTitle
        eyebrow="Content management"
        title="Article management"
        description="Manage legal articles, monitor workflow status, publish approved content, and open articles for editing."
      />

      {params.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {params.error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-legal-border bg-white p-5">
          <p className="text-sm text-slate-500">
            Total matching articles
          </p>
          <p className="mt-2 text-3xl font-semibold text-legal-navy">
            {total}
          </p>
        </div>

        <div className="rounded-xl border border-legal-border bg-white p-5">
          <p className="text-sm text-slate-500">Current page</p>
          <p className="mt-2 text-3xl font-semibold text-legal-navy">
            {currentPage}
          </p>
        </div>

        <div className="rounded-xl border border-legal-border bg-white p-5">
          <p className="text-sm text-slate-500">Total pages</p>
          <p className="mt-2 text-3xl font-semibold text-legal-navy">
            {totalPages}
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-legal-border bg-white">
        <div className="flex flex-col gap-4 border-b border-legal-border p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-legal-navy">
              All articles
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Search articles and filter by status. Open an article to
              edit it, submit it for legal review or publish it.
            </p>
          </div>

          <Link
            href="/admin/articles/new"
            className="inline-flex items-center justify-center rounded-lg bg-legal-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            + Create article
          </Link>
        </div>

        <form
          method="GET"
          action="/admin/articles"
          className="flex flex-col gap-3 border-b border-legal-border p-5 sm:flex-row"
        >
          <input
            type="search"
            name="search"
            defaultValue={search}
            placeholder="Search by title, slug, or content..."
            className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-legal-navy"
          />

          <select
            name="status"
            defaultValue={status}
            className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-legal-navy"
          >
            {statuses.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="rounded-lg border border-legal-navy px-5 py-2.5 text-sm font-semibold text-legal-navy hover:bg-slate-50"
          >
            Apply filters
          </button>
        </form>

        {!result.ok ? (
          <div className="p-8 text-center">
            <h3 className="font-semibold text-red-700">
              Unable to load articles
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {result.message ??
                "The API request failed. Check your login session and API server."}
            </p>
          </div>
        ) : articles.length === 0 ? (
          <div className="p-10 text-center">
            <h3 className="font-semibold text-legal-navy">
              No articles found
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Create your first article or change the search filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Article</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 font-semibold">Updated</th>
                  <th className="px-5 py-4 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {articles.map((article) => (
                  <tr
                    key={article._id}
                    className="align-top hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-legal-navy">
                        {article.title}
                      </p>
                      <p className="mt-1 break-all text-xs text-slate-500">
                        /{article.slug}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${statusBadgeClass(
                          article.status,
                        )}`}
                      >
                        {statusLabel(article.status)}
                      </span>

                      {article.publishedAt && (
                        <p className="mt-2 text-xs text-slate-500">
                          Published {formatDate(article.publishedAt)}
                        </p>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {formatDate(
                        article.updatedAt ?? article.createdAt,
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex min-w-[180px] flex-col items-end gap-2">
                        <Link
                          href={`/admin/articles/${article._id}`}
                          className="font-semibold text-legal-navy underline-offset-4 hover:underline"
                        >
                          View / Edit
                        </Link>

                        <span className="text-xs text-slate-500">
                          Review and publishing: open the article
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {result.ok && totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-legal-border p-5">
            <p className="text-sm text-slate-500">
              Page {currentPage} of {totalPages}
            </p>

            <div className="flex gap-2">
              {currentPage > 1 && (
                <Link
                  href={pageUrl(currentPage - 1)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50"
                >
                  Previous
                </Link>
              )}

              {currentPage < totalPages && (
                <Link
                  href={pageUrl(currentPage + 1)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50"
                >
                  Next
                </Link>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
