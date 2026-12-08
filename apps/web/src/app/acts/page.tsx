import { apiGet } from "@/lib/api";
import type { ActSummary } from "@/types/content";
import { SectionTitle } from "@/components/SectionTitle";
export const metadata = { title: "Acts and Legislation" };
export default async function ActsPage() {
  let acts: ActSummary[] = [];
  let unavailable = false;
  try {
    acts = await apiGet<ActSummary[]>("/acts?limit=30&page=1");
  } catch {
    unavailable = true;
  }
  return (
    <div className="container-page py-12">
      <SectionTitle
        eyebrow="Legislation library"
        title="Acts & legislation"
        description="Browse published legislation. Confirm amendments, commencement dates and official versions before relying on a provision."
      />
      {unavailable && (
        <p className="mt-8 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          API unavailable. Start the backend to load legislation.
        </p>
      )}
      {!unavailable && acts.length === 0 && (
        <p className="mt-8 rounded-xl border border-legal-border bg-white p-8 text-slate-600">
          No published acts are available yet.
        </p>
      )}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {acts.map((a) => (
          <article
            key={a._id}
            className="rounded-xl border border-legal-border bg-white p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-bold text-legal-navy">{a.title}</h2>
              <span className="shrink-0 rounded-full bg-sky-50 px-2 py-1 text-xs font-bold text-sky-800">
                {a.year ?? "Year n/a"}
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-500">
              Jurisdiction: {a.jurisdiction.replace("_", " ")}
            </p>
            {a.officialSourceUrl && (
              <a
                href={a.officialSourceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-block text-sm font-bold text-legal-blue"
              >
                Official source ↗
              </a>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
