import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionTitle } from "@/components/SectionTitle";
import { SourceForm, type SourceFormValues } from "@/components/admin/SourceForm";
import { adminApi } from "@/lib/admin-api";
import { statusLabel } from "@/lib/content-status";
import { updateSourceAction } from "../actions";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
};

export default async function EditSourcePage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const query = await searchParams;

  if (!/^[a-f\d]{24}$/i.test(id)) notFound();

  const result = await adminApi<SourceFormValues & { _id: string }>(`/admin/sources/${id}`);

  if (result.status === 404) notFound();

  if (!result.ok || !result.data) {
    return (
      <div className="space-y-4">
        <SectionTitle
          eyebrow="Content management"
          title="Unable to load source"
          description={result.message ?? "Check the API connection and try again."}
        />
        <Link href="/admin/sources" className="text-sm underline">
          Back to sources
        </Link>
      </div>
    );
  }

  const meta = result.meta as { articleUsage?: Record<string, number> } | undefined;
  const usage = meta?.articleUsage ?? {};
  const usageEntries = Object.entries(usage);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <SectionTitle
          eyebrow="Content management"
          title="Edit source"
          description="Title, URL and type cannot change while approved or published articles cite this source; add a new source instead."
        />
        <Link
          href="/admin/sources"
          className="rounded-lg border border-legal-border px-4 py-2.5 text-sm font-semibold text-legal-navy hover:bg-white"
        >
          ← Back to sources
        </Link>
      </div>

      {query.error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {query.error}
        </div>
      )}

      {query.saved && !query.error && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          Changes saved.
        </div>
      )}

      <p className="text-sm text-slate-600">
        Cited by:{" "}
        {usageEntries.length === 0
          ? "no articles"
          : usageEntries
              .map(([status, count]) => `${count} ${statusLabel(status).toLowerCase()}`)
              .join(", ")}
      </p>

      <SourceForm action={updateSourceAction} values={result.data} submitLabel="Save changes" />
    </div>
  );
}
