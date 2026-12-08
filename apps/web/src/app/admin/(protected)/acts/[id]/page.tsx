
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionTitle } from "@/components/SectionTitle";
import { adminApi } from "@/lib/admin-api";
import { requireAdmin } from "@/lib/admin-auth";
import { WorkflowPanel, type WorkflowItem } from "@/components/admin/WorkflowPanel";
import { statusBadgeClass, statusLabel } from "@/lib/content-status";

type Act = {
  _id: string;
  title: string;
  shortTitle?: string;
  slug: string;
  actNumber?: string;
  year?: number;
  jurisdiction: "central" | "state" | "union_territory";
  state?: string;
  officialSourceUrl?: string;
  enactmentDate?: string;
  effectiveFrom?: string;
  sourceAccessedAt?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
} & WorkflowItem;

type ApiResponse = {
  data?: Act | { act?: Act; data?: Act };
  message?: string;
};

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; workflow?: string; saved?: string }>;
};

function extractAct(response: ApiResponse | Act): Act | null {
  if ("_id" in response) {
    return response;
  }

  const data = response.data;

  if (!data) return null;

  if ("act" in data && data.act) {
    return data.act;
  }

  if ("data" in data && data.data) {
    return data.data;
  }

  return data as Act;
}

function formatDate(value?: string) {
  if (!value) return "Not provided";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not provided";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatJurisdiction(value: Act["jurisdiction"]) {
  switch (value) {
    case "central":
      return "Central";
    case "state":
      return "State";
    case "union_territory":
      return "Union Territory";
    default:
      return value;
  } 
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${statusBadgeClass(status)}`}
    >
      {statusLabel(status)}
    </span>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div className="min-w-0 border-b border-legal-border py-4 last:border-b-0">
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm leading-6 text-legal-navy">
        {value === undefined || value === null || value === ""
          ? "Not provided"
          : value}
      </dd>
    </div>
  );
}

export default async function ActDetailsPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const query = await searchParams;
  const admin = await requireAdmin();

  if (!/^[a-f\d]{24}$/i.test(id)) {
    notFound();
  }

  const response = await adminApi<Act | ApiResponse>(
    `/admin/acts/${encodeURIComponent(id)}`,
  );

  if (response.status === 404) {
    notFound();
  }

  const act = response.ok && response.data ? extractAct(response.data) : null;
  const loadError = act
    ? ""
    : response.message ?? "Unable to load this Act. Check the API connection.";

  if (!act) {
    return (
      <div className="space-y-6">
        <SectionTitle
          eyebrow="Admin module"
          title="Act details unavailable"
          description="The requested legislation record could not be loaded."
        />

        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
        >
          {loadError}
        </div>

        <Link
          href="/admin/acts"
          className="inline-flex rounded-lg border border-legal-border px-4 py-2.5 text-sm font-semibold text-legal-navy hover:bg-white"
        >
          ← Back to Acts
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <SectionTitle
          eyebrow="Admin module"
          title="Act details"
          description="Review the legislation record, publication status, jurisdiction and official source information."
        />

        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/acts"
            className="rounded-lg border border-legal-border px-4 py-2.5 text-sm font-semibold text-legal-navy hover:bg-white"
          >
            ← Back to Acts
          </Link>

          <Link
            href={`/admin/acts/${encodeURIComponent(act._id)}/edit`}
            className="rounded-lg bg-legal-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-legal-navy/90"
          >
            Edit Act
          </Link>
        </div>
      </div>

      {query.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {query.error}
        </div>
      )}

      {query.saved && !query.error && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          Changes saved.
        </div>
      )}

      <WorkflowPanel
        contentType="acts"
        item={act}
        role={admin.role}
        returnTo={`/admin/acts/${act._id}`}
        notice={query.workflow}
      />

      <section className="rounded-xl border border-legal-border bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
              {act.shortTitle || "Legislation record"}
            </p>

            <h2 className="mt-2 text-2xl font-bold leading-tight text-legal-navy">
              {act.title}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Slug: <span className="break-all">{act.slug}</span>
            </p>
          </div>

          <StatusBadge status={act.status} />
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Year
            </p>
            <p className="mt-2 text-xl font-bold text-legal-navy">
              {act.year || "—"}
            </p>
          </div>

          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Jurisdiction
            </p>
            <p className="mt-2 text-xl font-bold text-legal-navy">
              {formatJurisdiction(act.jurisdiction)}
            </p>
          </div>

          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Act number
            </p>
            <p className="mt-2 text-xl font-bold text-legal-navy">
              {act.actNumber || "—"}
            </p>
          </div>

          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              State / UT
            </p>
            <p className="mt-2 text-xl font-bold text-legal-navy">
              {act.state || "—"}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-legal-border bg-white p-5 sm:p-7">
        <h2 className="text-lg font-bold text-legal-navy">
          Legislation information
        </h2>

        <dl className="mt-3 grid gap-x-10 md:grid-cols-2">
          <Detail label="Official title" value={act.title} />
          <Detail label="Short title" value={act.shortTitle} />
          <Detail label="Slug" value={act.slug} />
          <Detail label="Act number" value={act.actNumber} />
          <Detail label="Year" value={act.year} />
          <Detail
            label="Jurisdiction"
            value={formatJurisdiction(act.jurisdiction)}
          />
          <Detail label="State / Union Territory" value={act.state} />
          <Detail label="Publication status" value={statusLabel(act.status)} />
        </dl>
      </section>

      <section className="rounded-xl border border-legal-border bg-white p-5 sm:p-7">
        <h2 className="text-lg font-bold text-legal-navy">
          Official source and dates
        </h2>

        <dl className="mt-3 grid gap-x-10 md:grid-cols-2">
          <Detail
            label="Enactment date"
            value={formatDate(act.enactmentDate)}
          />
          <Detail
            label="Effective from"
            value={formatDate(act.effectiveFrom)}
          />
          <Detail
            label="Source accessed on"
            value={formatDate(act.sourceAccessedAt)}
          />
          <Detail
            label="Last updated"
            value={formatDate(act.updatedAt)}
          />
        </dl>

        <div className="mt-5 border-t border-legal-border pt-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Official source URL
          </p>

          {act.officialSourceUrl ? (
            <a
              href={act.officialSourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex break-all text-sm font-semibold text-blue-700 underline underline-offset-4 hover:text-blue-900"
            >
              {act.officialSourceUrl}
            </a>
          ) : (
            <p className="mt-2 text-sm text-slate-500">
              No official source URL has been added.
            </p>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-legal-border bg-white p-5 sm:p-7">
        <h2 className="text-lg font-bold text-legal-navy">
          Internal notes
        </h2>

        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
          {act.notes || "No internal notes have been added."}
        </p>
      </section>

      <div className="flex flex-wrap justify-end gap-3">
        <Link
          href="/admin/acts"
          className="rounded-lg border border-legal-border px-4 py-2.5 text-sm font-semibold text-legal-navy hover:bg-white"
        >
          Back to Acts
        </Link>

        <Link
          href={`/admin/acts/${encodeURIComponent(act._id)}/edit`}
          className="rounded-lg bg-legal-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-legal-navy/90"
        >
          Edit this Act
        </Link>
      </div>
    </div>
  );
}
