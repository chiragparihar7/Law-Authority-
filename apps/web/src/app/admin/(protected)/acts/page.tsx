
import Link from "next/link";
import { redirect } from "next/navigation";
import { SectionTitle } from "@/components/SectionTitle";
import { adminApi } from "@/lib/admin-api";

type ActStatus = "draft" | "published" | "archived";
type Jurisdiction = "central" | "state" | "union_territory";

type Act = {
  _id: string;
  title: string;
  shortTitle?: string;
  slug: string;
  actNumber?: string;
  year?: number;
  jurisdiction: Jurisdiction;
  state?: string;
  status: ActStatus;
  officialSourceUrl?: string;
  enactmentDate?: string;
  effectiveFrom?: string;
  sourceAccessedAt?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type ActListData = {
  acts?: Act[];
  items?: Act[];
  results?: Act[];
  data?: Act[] | { acts?: Act[]; items?: Act[]; results?: Act[] };
  pagination?: Partial<Pagination>;
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
};

type ApiResponse = {
  success?: boolean;
  ok?: boolean;
  data?: ActListData | Act[];
  acts?: Act[];
  items?: Act[];
  pagination?: Partial<Pagination>;
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  message?: string;
};

type SearchParams = Promise<{
  page?: string;
  search?: string;
  status?: string;
  jurisdiction?: string;
  error?: string;
  success?: string;
}>;

type PageProps = {
  searchParams: SearchParams;
};

const PAGE_SIZE = 10;

const inputClass =
  "w-full rounded-lg border border-legal-border bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-legal-gold focus:ring-2 focus:ring-legal-gold/20";

function isActStatus(value: string): value is ActStatus {
  return ["draft", "published", "archived"].includes(value);
}

function isJurisdiction(value: string): value is Jurisdiction {
  return ["central", "state", "union_territory"].includes(value);
}

function extractList(response: unknown): {
  acts: Act[];
  pagination: Pagination;
} {
  const emptyPagination: Pagination = {
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  };

  if (!response || typeof response !== "object") {
    return { acts: [], pagination: emptyPagination };
  }

  const root = response as ApiResponse;
  const rootData = root.data;

  let acts: Act[] = [];
  let paginationSource: Partial<Pagination> = {};

  if (Array.isArray(rootData)) {
    acts = rootData as Act[];
  } else if (rootData && typeof rootData === "object") {
    const data = rootData as ActListData;

    if (Array.isArray(data.acts)) {
      acts = data.acts;
    } else if (Array.isArray(data.items)) {
      acts = data.items;
    } else if (Array.isArray(data.results)) {
      acts = data.results;
    } else if (Array.isArray(data.data)) {
      acts = data.data;
    } else if (data.data && typeof data.data === "object") {
      const nested = data.data;

      if (Array.isArray(nested.acts)) {
        acts = nested.acts;
      } else if (Array.isArray(nested.items)) {
        acts = nested.items;
      } else if (Array.isArray(nested.results)) {
        acts = nested.results;
      }
    }

    paginationSource = data.pagination ?? data;
  } else if (Array.isArray(root.acts)) {
    acts = root.acts;
  } else if (Array.isArray(root.items)) {
    acts = root.items;
  }

  if (!paginationSource.total && root.pagination) {
    paginationSource = root.pagination;
  }

  const page = Number(paginationSource.page ?? root.page ?? 1);
  const limit = Number(
    paginationSource.limit ?? root.limit ?? PAGE_SIZE,
  );
  const total = Number(paginationSource.total ?? root.total ?? acts.length);
  const totalPages = Number(
    paginationSource.totalPages ??
      root.totalPages ??
      Math.max(1, Math.ceil(total / Math.max(1, limit))),
  );

  return {
    acts,
    pagination: {
      page: Number.isFinite(page) && page > 0 ? page : 1,
      limit: Number.isFinite(limit) && limit > 0 ? limit : PAGE_SIZE,
      total: Number.isFinite(total) && total >= 0 ? total : acts.length,
      totalPages:
        Number.isFinite(totalPages) && totalPages > 0 ? totalPages : 1,
    },
  };
}

function getStatusClasses(status: ActStatus) {
  switch (status) {
    case "published":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "draft":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    case "archived":
      return "bg-slate-100 text-slate-600 ring-slate-200";
  }
}

function StatusBadge({ status }: { status: ActStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${getStatusClasses(status)}`}
    >
      {status}
    </span>
  );
}

function formatJurisdiction(value: Jurisdiction) {
  switch (value) {
    case "central":
      return "Central";
    case "state":
      return "State";
    case "union_territory":
      return "Union Territory";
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
    timeZone: "UTC",
  }).format(date);
}

function buildPageUrl(
  page: number,
  filters: {
    search: string;
    status: string;
    jurisdiction: string;
  },
) {
  const params = new URLSearchParams();

  params.set("page", String(page));

  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  if (filters.jurisdiction) {
    params.set("jurisdiction", filters.jurisdiction);
  }

  return `/admin/acts?${params.toString()}`;
}

function StatCard({
  label,
  value,
  description,
}: {
  label: string;
  value: number;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-legal-border bg-white p-5">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-legal-navy">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

export async function deleteActAction(formData: FormData) {
  "use server";

  const id = String(formData.get("id") ?? "").trim();

  if (!id) {
    redirect("/admin/acts?error=Missing%20Act%20ID");
  }

  try {
    await adminApi(`/admin/acts/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to delete this Act.";

    redirect(`/admin/acts?error=${encodeURIComponent(message)}`);
  }

  redirect("/admin/acts?success=deleted");
}

export default async function ActsPage({ searchParams }: PageProps) {
  const params = await searchParams;

  const pageNumber = Number(params.page ?? 1);
  const page = Number.isFinite(pageNumber) && pageNumber > 0
    ? Math.floor(pageNumber)
    : 1;

  const search = (params.search ?? "").trim();
  const status = params.status ?? "";
  const jurisdiction = params.jurisdiction ?? "";

  const filters = { search, status, jurisdiction };

  const query = new URLSearchParams();
  query.set("page", String(page));
  query.set("limit", String(PAGE_SIZE));

  if (search) query.set("search", search);
  if (isActStatus(status)) query.set("status", status);
  if (isJurisdiction(jurisdiction)) {
    query.set("jurisdiction", jurisdiction);
  }

  let acts: Act[] = [];
  let pagination: Pagination = {
    page,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  };
  let loadError = "";

  try {
    const response = await adminApi<unknown>(
      `/admin/acts?${query.toString()}`,
    );

    const result = extractList(response);
    acts = result.acts;
    pagination = result.pagination;
  } catch (error) {
    loadError =
      error instanceof Error
        ? error.message
        : "Unable to load Acts. Please try again.";
  }

  const publishedCount = acts.filter(
    (act) => act.status === "published",
  ).length;

  const draftCount = acts.filter((act) => act.status === "draft").length;

  const archivedCount = acts.filter(
    (act) => act.status === "archived",
  ).length;

  const hasFilters = Boolean(search || status || jurisdiction);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
        <SectionTitle
          eyebrow="Admin module"
          title="Acts and legislation"
          description="Manage legislation records, jurisdiction, publication status and official source links."
        />

        <Link
          href="/admin/acts/new"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-legal-navy px-5 py-3 text-sm font-semibold text-white transition hover:bg-legal-navy/90"
        >
          <span aria-hidden="true">+</span>
          Add new Act
        </Link>
      </div>

      {params.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {params.error}
        </div>
      )}

      {params.success && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {params.success === "created" && "Act created successfully."}
          {params.success === "updated" && "Act updated successfully."}
          {params.success === "deleted" && "Act deleted successfully."}
          {!["created", "updated", "deleted"].includes(params.success) &&
            "Operation completed successfully."}
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-5"
        >
          <p className="font-semibold text-red-800">
            Could not load the Acts list
          </p>
          <p className="mt-1 text-sm text-red-700">{loadError}</p>
          <p className="mt-2 text-xs text-red-600">
            Check your admin session, API server and admin endpoint response.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total matching records"
          value={pagination.total}
          description="Records matching the current filters"
        />
        <StatCard
          label="Published on this page"
          value={publishedCount}
          description="Published records in this result"
        />
        <StatCard
          label="Drafts on this page"
          value={draftCount}
          description="Records still being prepared"
        />
        <StatCard
          label="Archived on this page"
          value={archivedCount}
          description="Archived records in this result"
        />
      </div>

      <section className="rounded-xl border border-legal-border bg-white p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-legal-navy">
            Search and filters
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Find legislation by title, Act number, status or jurisdiction.
          </p>
        </div>

        <form
          action="/admin/acts"
          method="GET"
          className="grid grid-cols-1 items-end gap-4 md:grid-cols-2 xl:grid-cols-4"
        >
          <label className="block text-sm font-semibold text-legal-navy xl:col-span-1">
            Search
            <input
              type="search"
              name="search"
              defaultValue={search}
              placeholder="Search title or Act number..."
              className={`${inputClass} mt-2`}
            />
          </label>

          <label className="block text-sm font-semibold text-legal-navy">
            Publication status
            <select
              name="status"
              defaultValue={isActStatus(status) ? status : ""}
              className={`${inputClass} mt-2`}
            >
              <option value="">All statuses</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </label>

          <label className="block text-sm font-semibold text-legal-navy">
            Jurisdiction
            <select
              name="jurisdiction"
              defaultValue={
                isJurisdiction(jurisdiction) ? jurisdiction : ""
              }
              className={`${inputClass} mt-2`}
            >
              <option value="">All jurisdictions</option>
              <option value="central">Central</option>
              <option value="state">State</option>
              <option value="union_territory">Union Territory</option>
            </select>
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="rounded-lg bg-legal-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-legal-navy/90"
            >
              Apply filters
            </button>

            <Link
              href="/admin/acts"
              className="rounded-lg border border-legal-border px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Reset
            </Link>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-legal-border bg-white">
        <div className="flex flex-col gap-2 border-b border-legal-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-legal-navy">
              Legislation records
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {pagination.total} record{pagination.total === 1 ? "" : "s"} found
            </p>
          </div>

          {hasFilters && (
            <Link
              href="/admin/acts"
              className="text-sm font-semibold text-legal-navy hover:underline"
            >
              Clear filters
            </Link>
          )}
        </div>

        {!loadError && acts.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-2xl text-slate-500">
              §
            </div>

            <h3 className="mt-4 text-lg font-bold text-legal-navy">
              {hasFilters ? "No matching Acts found" : "No Acts added yet"}
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              {hasFilters
                ? "Try changing your search terms or filters to find the legislation record."
                : "Start by adding your first legislation record with its official title, jurisdiction and source information."}
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {hasFilters && (
                <Link
                  href="/admin/acts"
                  className="rounded-lg border border-legal-border px-4 py-2.5 text-sm font-semibold text-legal-navy hover:bg-slate-50"
                >
                  Clear filters
                </Link>
              )}

              {!hasFilters && (
                <Link
                  href="/admin/acts/new"
                  className="rounded-lg bg-legal-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-legal-navy/90"
                >
                  + Create first Act
                </Link>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] border-collapse text-left">
                <thead className="bg-slate-50">
                  <tr className="border-b border-legal-border">
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Act
                    </th>
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Year / number
                    </th>
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Jurisdiction
                    </th>
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Status
                    </th>
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Updated
                    </th>
                    <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-legal-border">
                  {acts.map((act) => (
                    <tr
                      key={act._id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <Link
                          href={`/admin/acts/${encodeURIComponent(act._id)}`}
                          className="font-semibold leading-6 text-legal-navy hover:text-blue-700 hover:underline"
                        >
                          {act.title}
                        </Link>

                        {act.shortTitle && (
                          <p className="mt-1 text-xs text-slate-500">
                            {act.shortTitle}
                          </p>
                        )}

                        <p className="mt-1 break-all text-xs text-slate-400">
                          /{act.slug}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-700">
                          {act.year ?? "—"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {act.actNumber || "No Act number"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm text-slate-700">
                          {formatJurisdiction(act.jurisdiction)}
                        </p>
                        {act.state && (
                          <p className="mt-1 text-xs text-slate-500">
                            {act.state}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={act.status} />
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-500">
                        {formatDate(act.updatedAt || act.createdAt)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-3">
                          <Link
                            href={`/admin/acts/${encodeURIComponent(act._id)}`}
                            className="text-sm font-semibold text-slate-600 hover:text-legal-navy hover:underline"
                          >
                            View
                          </Link>

                          <Link
                            href={`/admin/acts/${encodeURIComponent(act._id)}/edit`}
                            className="text-sm font-semibold text-blue-700 hover:text-blue-900 hover:underline"
                          >
                            Edit
                          </Link>

                          <form action={deleteActAction}>
                            <input
                              type="hidden"
                              name="id"
                              value={act._id}
                            />
                            <button
                              type="submit"
                              className="text-sm font-semibold text-red-600 hover:text-red-800 hover:underline"
                            >
                              Delete
                            </button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-legal-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-sm text-slate-500">
                Page {pagination.page} of {pagination.totalPages}
                <span className="mx-2">·</span>
                {pagination.total} total records
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {pagination.page > 1 ? (
                  <Link
                    href={buildPageUrl(pagination.page - 1, filters)}
                    className="rounded-lg border border-legal-border px-3 py-2 text-sm font-medium text-legal-navy hover:bg-slate-50"
                  >
                    ← Previous
                  </Link>
                ) : (
                  <span className="cursor-not-allowed rounded-lg border border-legal-border px-3 py-2 text-sm text-slate-300">
                    ← Previous
                  </span>
                )}

                {Array.from(
                  { length: Math.min(5, pagination.totalPages) },
                  (_, index) => {
                    const firstPage = Math.max(
                      1,
                      Math.min(
                        pagination.page - 2,
                        pagination.totalPages - 4,
                      ),
                    );
                    return firstPage + index;
                  },
                ).map((pageNumber) => (
                  <Link
                    key={pageNumber}
                    href={buildPageUrl(pageNumber, filters)}
                    aria-current={
                      pageNumber === pagination.page ? "page" : undefined
                    }
                    className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                      pageNumber === pagination.page
                        ? "bg-legal-navy text-white"
                        : "border border-legal-border text-legal-navy hover:bg-slate-50"
                    }`}
                  >
                    {pageNumber}
                  </Link>
                ))}

                {pagination.page < pagination.totalPages ? (
                  <Link
                    href={buildPageUrl(pagination.page + 1, filters)}
                    className="rounded-lg border border-legal-border px-3 py-2 text-sm font-medium text-legal-navy hover:bg-slate-50"
                  >
                    Next →
                  </Link>
                ) : (
                  <span className="cursor-not-allowed rounded-lg border border-legal-border px-3 py-2 text-sm text-slate-300">
                    Next →
                  </span>
                )}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
