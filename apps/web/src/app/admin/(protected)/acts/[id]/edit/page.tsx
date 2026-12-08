import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionTitle } from "@/components/SectionTitle";
import { ActForm, type ActFormValues } from "@/components/admin/ActForm";
import { adminApi } from "@/lib/admin-api";
import { statusLabel } from "@/lib/content-status";
import { updateActAction } from "../../actions";

type Act = ActFormValues & {
  _id: string;
  status: string;
};

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function EditActPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const query = await searchParams;

  if (!/^[a-f\d]{24}$/i.test(id)) {
    notFound();
  }

  const result = await adminApi<Act>(`/admin/acts/${encodeURIComponent(id)}`);

  if (result.status === 404) {
    notFound();
  }

  if (!result.ok || !result.data) {
    return (
      <div className="space-y-6">
        <SectionTitle
          eyebrow="Admin module"
          title="Unable to load Act"
          description={result.message ?? "Check the API connection and try again."}
        />
        <Link
          href="/admin/acts"
          className="inline-flex rounded-lg border border-legal-border px-4 py-2.5 text-sm font-semibold text-legal-navy hover:bg-white"
        >
          ← Back to Acts
        </Link>
      </div>
    );
  }

  const act = result.data;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <SectionTitle
          eyebrow="Admin module"
          title="Edit Act"
          description={`Current status: ${statusLabel(act.status)}. Changing legal details of an approved Act withdraws its approval; a published Act must be unpublished before its legal details can change.`}
        />

        <Link
          href={`/admin/acts/${encodeURIComponent(act._id)}`}
          className="rounded-lg border border-legal-border px-4 py-2.5 text-sm font-semibold text-legal-navy hover:bg-white"
        >
          ← Back to Act
        </Link>
      </div>

      {query.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {query.error}
        </div>
      )}

      <ActForm action={updateActAction} submitLabel="Save changes" initialValues={act} />
    </div>
  );
}
