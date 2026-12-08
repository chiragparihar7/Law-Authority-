
import Link from "next/link";
import { redirect } from "next/navigation";
import { SectionTitle } from "@/components/SectionTitle";
import { adminApi } from "@/lib/admin-api";

type ArticleStatus =
  | "draft"
  | "in_review"
  | "approved"
  | "published"
  | "archived";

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
    updated?: string;
    error?: string;
  }>;
};

const statuses: { value: "" | ArticleStatus; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "in_review", label: "In review" },
  { value: "approved", label: "Approved" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

const validStatuses = statuses
  .filter((item) => item.value !== "")
  .map((item) => item.value) as ArticleStatus[];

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

function statusLabel(status: ArticleStatus) {
  return status.replace("_", " ");
}

function statusBadgeClass(status: ArticleStatus) {
  switch (status) {
    case "published":
      return "bg-green-100 text-green-800";
    case "approved":
      return "bg-blue-100 text-blue-800";
    case "in_review":
      return "bg-amber-100 text-amber-800";
    case "archived":
      return "bg-slate-200 text-slate-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

function safeReturnPath(value: string) {
  // Only permit redirects back to the article-management section.
  if (
    value.startsWith("/admin/articles") &&
    !value.startsWith("//") &&
    !value.includes("\\")
  ) {
    return value;
  }

  return "/admin/articles";
}

async function updateArticleStatus(formData: FormData) {
  "use server";

  const articleId = String(formData.get("articleId") ?? "").trim();
  const requestedStatus = String(formData.get("status") ?? "");
  const returnTo = safeReturnPath(
    String(formData.get("returnTo") ?? "/admin/articles"),
  );

  if (!/^[a-f\d]{24}$/i.test(articleId)) {
    redirect(
      `${returnTo}${returnTo.includes("?") ? "&" : "?"}error=${encodeURIComponent(
        "Invalid article ID.",
      )}`,
    );
  }

  if (!validStatuses.includes(requestedStatus as ArticleStatus)) {
    redirect(
      `${returnTo}${returnTo.includes("?") ? "&" : "?"}error=${encodeURIComponent(
        "Please select a valid article status.",
      )}`,
    );
  }

  try {
    const result = await adminApi(
      `/admin/articles/${articleId}`,
      {
        method: "PATCH",
        body: { status: requestedStatus },
      },
    );

    if (!result.ok) {
      redirect(
        `${returnTo}${returnTo.includes("?") ? "&" : "?"}error=${encodeURIComponent(
          result.message ?? "Unable to update article status.",
        )}`,
      );
    }
  } catch {
    // A redirect throws internally in Next.js; let Next.js handle it.
    // Other errors are reported below.
    redirect(
      `${returnTo}${returnTo.includes("?") ? "&" : "?"}error=${encodeURIComponent(
        "The status update failed. Check your API endpoint and server logs.",
      )}`,
    );
  }

  redirect(
    `${returnTo}${returnTo.includes("?") ? "&" : "?"}updated=1`,
  );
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

  const messageUrl = `/admin/articles?${new URLSearchParams({
    ...(search ? { search } : {}),
    ...(status ? { status } : {}),
    page: String(currentPage),
  }).toString()}`;

  return (
    <div className="space-y-8">
      <SectionTitle
        eyebrow="Content management"
        title="Article management"
        description="Manage legal articles, monitor workflow status, publish approved content, and open articles for editing."
      />

      {params.updated === "1" && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800"
        >
          Article status updated successfully.
        </div>
      )}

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
              Search articles, filter their status, and update the
              publication workflow.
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
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-medium capitalize ${statusBadgeClass(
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
                      <div className="flex min-w-[290px] flex-col items-end gap-3">
                        <Link
                          href={`/admin/articles/${article._id}`}
                          className="font-semibold text-legal-navy underline-offset-4 hover:underline"
                        >
                          View / Edit
                        </Link>

                        <form
                          action={updateArticleStatus}
                          className="flex flex-wrap items-center justify-end gap-2"
                        >
                          <input
                            type="hidden"
                            name="articleId"
                            value={article._id}
                          />

                          <input
                            type="hidden"
                            name="returnTo"
                            value={messageUrl}
                          />

                          <select
                            name="status"
                            defaultValue={article.status}
                            aria-label={`Status for ${article.title}`}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm capitalize outline-none focus:border-legal-navy"
                          >
                            {validStatuses.map((item) => (
                              <option key={item} value={item}>
                                {statusLabel(item)}
                              </option>
                            ))}
                          </select>

                          <button
                            type="submit"
                            className="rounded-lg bg-legal-navy px-3 py-2 text-sm font-semibold text-white transition hover:opacity-90"
                          >
                            Update Status
                          </button>
                        </form>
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
