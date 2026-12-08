import Link from "next/link";
import { SectionTitle } from "@/components/SectionTitle";
import { sourceTypeLabel, type SourceFormValues } from "@/components/admin/SourceForm";
import { adminApi } from "@/lib/admin-api";

type Source = SourceFormValues & { _id: string; updatedAt?: string };

type Pagination = { page: number; limit: number; total: number; totalPages: number };

type PageProps = {
  searchParams: Promise<{ search?: string; page?: string; error?: string; success?: string }>;
};

export default async function SourcesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const search = params.search?.trim() ?? "";
  const page = Math.max(1, Math.floor(Number(params.page) || 1));

  const query = new URLSearchParams({ page: String(page), limit: "20" });
  if (search) query.set("search", search);

  const result = await adminApi<Source[]>(`/admin/sources?${query.toString()}`);
  const sources = result.ok && Array.isArray(result.data) ? result.data : [];
  const meta = result.meta as Pagination | undefined;
  const totalPages = Math.max(1, meta?.totalPages ?? 1);

  const pageUrl = (next: number) => {
    const qs = new URLSearchParams({ page: String(next) });
    if (search) qs.set("search", search);
    return `/admin/sources?${qs.toString()}`;
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <SectionTitle
          eyebrow="Content management"
          title="Sources"
          description="Official and reliable sources that articles cite. Sources cannot be deleted, so the evidence behind reviewed content stays available."
        />
        <Link
          href="/admin/sources/new"
          className="rounded-lg bg-legal-navy px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          Add source
        </Link>
      </div>

      {params.error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {params.error}
        </div>
      )}
      {params.success && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {params.success}
        </div>
      )}

      <form className="flex flex-wrap gap-3" action="/admin/sources">
        <input
          name="search"
          defaultValue={search}
          maxLength={100}
          placeholder="Search title, publisher or URL"
          className="min-w-[240px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
        />
        <button type="submit" className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          Search
        </button>
      </form>

      <section className="overflow-hidden rounded-xl border border-legal-border bg-white">
        {!result.ok ? (
          <p className="p-6 text-sm text-red-700">{result.message ?? "Unable to load sources."}</p>
        ) : sources.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No sources found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Title</th>
                  <th className="px-5 py-3 font-semibold">Type</th>
                  <th className="px-5 py-3 font-semibold">Publisher</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sources.map((source) => (
                  <tr key={source._id}>
                    <td className="max-w-md px-5 py-4">
                      <p className="font-medium text-legal-navy">{source.title}</p>
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-all text-xs text-blue-700 underline"
                      >
                        {source.url}
                      </a>
                    </td>
                    <td className="px-5 py-4 text-slate-600">{sourceTypeLabel(source.sourceType)}</td>
                    <td className="px-5 py-4 text-slate-600">{source.publisher || "—"}</td>
                    <td className="px-5 py-4 text-right">
                      <Link href={`/admin/sources/${source._id}`} className="font-semibold text-legal-navy hover:underline">
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {result.ok && totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-legal-border p-5 text-sm">
            <span className="text-slate-500">
              Page {meta?.page ?? page} of {totalPages}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link href={pageUrl(page - 1)} className="rounded-lg border border-slate-200 px-3 py-2 hover:bg-slate-50">
                  Previous
                </Link>
              )}
              {page < totalPages && (
                <Link href={pageUrl(page + 1)} className="rounded-lg border border-slate-200 px-3 py-2 hover:bg-slate-50">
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
