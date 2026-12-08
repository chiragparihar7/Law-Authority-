
import Link from "next/link";
import { adminApi } from "@/lib/admin-api";
import { SectionTitle } from "@/components/SectionTitle";

export const dynamic = "force-dynamic";

type LegalTerm = {
  _id: string;
  term: string;
  slug: string;
  definition: string;
  language?: string;
  sourceUrl?: string;
  status: "draft" | "published" | "archived";
  createdAt?: string;
  updatedAt?: string;
};

type LegalTermListResponse =
  | LegalTerm[]
  | {
      items?: LegalTerm[];
      terms?: LegalTerm[];
    };

type PageProps = {
  searchParams: Promise<{
    search?: string;
    status?: string;
    page?: string;
    error?: string;
    success?: string;
  }>;
};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-legal-gold focus:ring-2 focus:ring-legal-gold/20";

function statusClass(status: LegalTerm["status"]) {
  switch (status) {
    case "published":
      return "bg-emerald-50 text-emerald-700";
    case "archived":
      return "bg-slate-100 text-slate-600";
    default:
      return "bg-amber-50 text-amber-700";
  }
}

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

function getItems(result?: LegalTermListResponse): LegalTerm[] {
  if (Array.isArray(result)) return result;
  return result?.items ?? result?.terms ?? [];
}

function buildQuery(values: Record<string, string>) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value);
  }

  const query = params.toString();
  return query ? `?${query}` : "";
}

export default async function LegalTermsAdminPage({
  searchParams,
}: PageProps) {
  const params = await searchParams;

  const search = params.search?.trim() ?? "";
  const status = ["draft", "published", "archived"].includes(
    params.status ?? "",
  )
    ? params.status!
    : "";
  const page = Math.max(1, Number(params.page) || 1);

  const query = new URLSearchParams({
    page: String(page),
    limit: "20",
  });

  if (search) query.set("search", search);
  if (status) query.set("status", status);

  const result = await adminApi<LegalTermListResponse>(
    `/admin/legal-terms?${query.toString()}`,
  );

  const items = result.ok ? getItems(result.data) : [];
  const meta = result.meta as
    | { totalPages?: number; total?: number; page?: number }
    | undefined;

  const totalPages = Math.max(1, meta?.totalPages ?? 1);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex-1">
          <SectionTitle
            eyebrow="Admin module"
            title="Legal dictionary management"
            description="Create definitions, attach source links and manage publication status."
          />
        </div>

        <Link
          href="/admin/terms/new"
          className="inline-flex shrink-0 items-center justify-center rounded-lg bg-legal-navy px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
        >
          + Add legal term
        </Link>
      </div>

      {params.success && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          {params.success}
        </div>
      )}

      {params.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {params.error}
        </div>
      )}

      {!result.ok && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-white p-6"
        >
          <h2 className="font-semibold text-legal-navy">
            Unable to load legal terms
          </h2>
          <p className="mt-2 text-sm text-red-700">
            {result.message ??
              "Check your admin session and API server, then try again."}
          </p>
        </div>
      )}

      <form
        method="GET"
        className="grid gap-3 rounded-xl border border-legal-border bg-white p-4 sm:grid-cols-[1fr_190px_auto_auto] sm:items-end"
      >
        <div>
          <label
            htmlFor="search"
            className="mb-1.5 block text-sm font-medium text-legal-navy"
          >
            Search terms
          </label>
          <input
            id="search"
            name="search"
            defaultValue={search}
            placeholder="Search term, slug or definition"
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="status"
            className="mb-1.5 block text-sm font-medium text-legal-navy"
          >
            Publication status
          </label>
          <select
            id="status"
            name="status"
            defaultValue={status}
            className={inputClass}
          >
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <button
          type="submit"
          className="rounded-lg bg-legal-navy px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          Apply filters
        </button>

        <Link
          href="/admin/terms"
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Reset
        </Link>
      </form>

      {result.ok && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
            <p>
              Showing {items.length} term{items.length === 1 ? "" : "s"}
              {meta?.total !== undefined ? ` of ${meta.total}` : ""}
            </p>
            <p>Page {page} of {totalPages}</p>
          </div>

          <div className="overflow-hidden rounded-xl border border-legal-border bg-white">
            {items.length === 0 ? (
              <div className="p-10 text-center">
                <h2 className="text-lg font-semibold text-legal-navy">
                  No legal terms found
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Try changing your filters or create your first legal term.
                </p>
                <Link
                  href="/admin/terms/new"
                  className="mt-5 inline-flex rounded-lg bg-legal-navy px-5 py-3 text-sm font-semibold text-white"
                >
                  Create legal term
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[800px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Term</th>
                      <th className="px-5 py-4 font-semibold">Language</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                      <th className="px-5 py-4 font-semibold">Updated</th>
                      <th className="px-5 py-4 text-right font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {items.map((item) => (
                      <tr key={item._id} className="align-top hover:bg-slate-50/70">
                        <td className="max-w-md px-5 py-4">
                          <p className="font-semibold text-legal-navy">
                            {item.term}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            /{item.slug}
                          </p>
                          <p className="mt-2 line-clamp-2 text-slate-600">
                            {item.definition}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {(item.language || "en").toUpperCase()}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(item.status)}`}
                          >
                            {item.status}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                          {formatDate(item.updatedAt ?? item.createdAt)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-right">
                          <Link
                            href={`/admin/terms/${item._id}`}
                            className="font-semibold text-legal-blue hover:underline"
                          >
                            Edit
                          </Link>

                          {item.sourceUrl && (
                            <a
                              href={item.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-4 font-semibold text-slate-600 hover:underline"
                            >
                              Source ↗
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-4">
            {page > 1 ? (
              <Link
                href={`/admin/terms${buildQuery({
                  search,
                  status,
                  page: String(page - 1),
                })}`}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                ← Previous
              </Link>
            ) : (
              <span />
            )}

            {page < totalPages && (
              <Link
                href={`/admin/terms${buildQuery({
                  search,
                  status,
                  page: String(page + 1),
                })}`}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Next →
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  );
}
