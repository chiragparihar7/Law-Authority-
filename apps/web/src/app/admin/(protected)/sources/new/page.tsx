import Link from "next/link";
import { SectionTitle } from "@/components/SectionTitle";
import { SourceForm } from "@/components/admin/SourceForm";
import { createSourceAction } from "../actions";

type PageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function NewSourcePage({ searchParams }: PageProps) {
  const query = await searchParams;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <SectionTitle
          eyebrow="Content management"
          title="Add source"
          description="Record an official or reliable source that articles can cite. Verify the URL before saving."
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

      <SourceForm action={createSourceAction} submitLabel="Create source" />
    </div>
  );
}
