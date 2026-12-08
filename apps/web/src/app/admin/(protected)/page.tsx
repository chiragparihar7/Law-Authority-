
import { SectionTitle } from "@/components/SectionTitle";

const modules = [
  {
    title: "Articles",
    detail: "Drafts, reviews, SEO metadata and publishing.",
  },
  {
    title: "Acts & sections",
    detail: "Legislation records, source URLs and effective dates.",
  },
  {
    title: "Judgments",
    detail: "Court, citations, decision dates and source documents.",
  },
  {
    title: "Legal terms",
    detail: "Definitions, language and supporting references.",
  },
];

export default function AdminPage() {
  return (
    <div>
      <SectionTitle
        eyebrow="Content operations"
        title="Admin overview"
        description="Editorial control centre scaffold. Connect each module to protected API routes and audit every privileged action."
      />

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {modules.map((module) => (
          <div
            key={module.title}
            className="rounded-xl border border-legal-border bg-white p-5"
          >
            <h2 className="font-bold text-legal-navy">
              {module.title}
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-600">
              {module.detail}
            </p>

            <span className="mt-4 inline-block rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">
              Scaffold
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
