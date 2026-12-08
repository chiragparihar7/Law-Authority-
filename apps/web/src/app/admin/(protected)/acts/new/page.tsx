import Link from "next/link";
import { SectionTitle } from "@/components/SectionTitle";
import { ActForm } from "@/components/admin/ActForm";
import { createActAction } from "../actions";

type PageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function NewActPage({ searchParams }: PageProps) {
  const params = await searchParams;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <SectionTitle
          eyebrow="Admin module"
          title="Add a new Act"
          description="Create a legislation record with its jurisdiction, publication status, important dates and verified official source."
        />

        <Link
          href="/admin/acts"
          className="rounded-lg border border-legal-border px-4 py-2 text-sm font-semibold text-legal-navy hover:bg-white"
        >
          ← Back to Acts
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

      <ActForm
        action={createActAction}
        submitLabel="Create Act"
        initialValues={{
          jurisdiction: "central",
          status: "draft",
        }}
      />
    </div>
  );
}