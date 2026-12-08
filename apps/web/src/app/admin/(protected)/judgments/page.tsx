
import Link from "next/link";
import { SectionTitle } from "@/components/SectionTitle";
import { adminApi } from "@/lib/admin-api";

type JudgmentStatus = "draft" | "published" | "archived";

type Judgment = {
  _id: string;
  title: string;
  slug: string;
  court: string;
  caseNumber?: string;
  citation?: string;
  decisionDate?: string;
  status: JudgmentStatus;
  createdAt?: string;
  updatedAt?: string;
};

type JudgmentPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type PageProps = {
  searchParams: Promise<{
    page?: string;
    search?: string;
    status?: string;
    court?: string;
  }>;
};

const statuses = [
  { value: "", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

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

function statusClass(status: JudgmentStatus) {
  switch (status) {
    case "published":
      return "bg-green-100 text-green-800";
    case "archived":
      return "bg-slate-200 text-slate-700";
    default:
      return "bg-amber-100 text-amber-800";
  }
}

export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;

  const parsedPage = Number(params.page ?? 1);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1
    ? Math.floor(parsedPage)
    : 1;

  const search = params.search?.trim() ?? "";
  const court = params.court?.trim() ?? "";
  const status = statuses.some((item) => item.value === params.status)
    ? params.status ?? ""
    : "";

  const query = new URLSearchParams({
    page: String(page),
    limit: "10",
  });

  if (search) query.set("search", search);
  if (court) query.set("court", court);
  if (status) query.set("status", status);

  const result = await adminApi<Judgment[]>(
    `/admin/judgments?${query.toString()}`,
  );

  const judgments = result.ok && Array.isArray(result.data)
    ? result.data
    : [];

  const pagination = result.meta as JudgmentPagination | undefined;
  const total = pagination?.total ?? judgments.length;
  const currentPage = pagination?.page ?? page;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);

  function pageUrl(nextPage: number) {
    const next = new URLSearchParams();

    if (search) next.set("search", search);
    if (court) next.set("court", court);
    if (status) next.set("status", status);

    next.set("page", String(nextPage));
    return `/admin/judgments?${next.toString()}`;
  }

  return (
    <div className="space-y-8">
      <SectionTitle
        eyebrow="Content management"
        title="Judgment management"
        description="Manage court judgments, case citations, decision dates, source URLs and publication status."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Matching judgments", value: total },
          { label: "Current page", value: currentPage },
          { label: "Total pages", value: pagination?.totalPages ?? 0 },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-legal-border bg-white p-5"
          >
            <p className="text-sm text-slate-500">{item.label}</p>
            <p className="mt-2 text-3xl font-semibold text-legal-navy">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-xl border border-legal-border bg-white">
        <div className="flex flex-col gap-4 border-b border-legal-border p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-legal-navy">
              All judgments
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Search by title, citation, case number or court.
            </p>
          </div>

          <Link
            href="/admin/judgments/new"
            className="inline-flex items-center justify-center rounded-lg bg-legal-navy px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
          >
            + Create judgment
          </Link>
        </div>

        <form
          method="GET"
          action="/admin/judgments"
          className="grid gap-3 border-b border-legal-border p-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          <input
            type="search"
            name="search"
            defaultValue={search}
            placeholder="Search judgments..."
            className="min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
          />

          <input
            type="text"
            name="court"
            defaultValue={court}
            placeholder="Filter by court"
            className="min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
          />

          <select
            name="status"
            defaultValue={status}
            className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm capitalize"
          >
            {statuses.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="rounded-lg bg-legal-navy px-4 py-2.5 text-sm font-semibold text-white"
          >
            Apply filters
          </button>
        </form>

        {!result.ok ? (
          <div className="p-8 text-center" role="alert">
            <h3 className="font-semibold text-red-700">
              Unable to load judgments
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {result.message ?? "Check your login session and API server."}
            </p>
          </div>
        ) : judgments.length === 0 ? (
          <div className="p-10 text-center">
            <h3 className="font-semibold text-legal-navy">
              No judgments found
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Create your first judgment or adjust the filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Judgment</th>
                  <th className="px-5 py-4">Court / Citation</th>
                  <th className="px-5 py-4">Decision date</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Updated</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {judgments.map((judgment) => (
                  <tr key={judgment._id} className="align-top hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-legal-navy">
                        {judgment.title}
                      </p>
                      <p className="mt-1 break-all text-xs text-slate-500">
                        /{judgment.slug}
                      </p>
                      {judgment.caseNumber && (
                        <p className="mt-1 text-xs text-slate-500">
                          {judgment.caseNumber}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <p>{judgment.court}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {judgment.citation || "No citation"}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      {formatDate(judgment.decisionDate)}
                    </td>

                    <td className="px-5 py-4">
                      <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium capitalize ${statusClass(judgment.status)}`}>
                        {judgment.status}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {formatDate(judgment.updatedAt ?? judgment.createdAt)}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/admin/judgments/${judgment._id}`}
                        className="font-semibold text-legal-navy underline-offset-4 hover:underline"
                      >
                        View / Edit
                      </Link>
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
