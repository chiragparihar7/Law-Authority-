import Link from "next/link";

export type SourceFormValues = {
  _id?: string;
  title?: string;
  publisher?: string;
  url?: string;
  sourceType?: string;
  accessedAt?: string;
  reliabilityNotes?: string;
};

const SOURCE_TYPE_LABELS: Record<string, string> = {
  official: "Official (legislation, gazette)",
  court: "Court",
  government: "Government / regulator",
  secondary: "Secondary (commentary, journal)",
  other: "Other",
};

const inputClass =
  "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-legal-gold focus:ring-2 focus:ring-legal-gold/20";

const labelClass = "block text-sm font-medium text-legal-navy";

function dateValue(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

export function SourceForm({
  action,
  values = {},
  submitLabel,
}: {
  action: (formData: FormData) => void | Promise<void>;
  values?: SourceFormValues;
  submitLabel: string;
}) {
  return (
    <form action={action} className="space-y-6">
      {values._id && <input type="hidden" name="id" value={values._id} />}

      <section className="rounded-xl border border-legal-border bg-white p-5 sm:p-7">
        <div className="grid gap-5 md:grid-cols-2">
          <label className={`${labelClass} md:col-span-2`}>
            Title *
            <input
              name="title"
              required
              minLength={3}
              maxLength={240}
              defaultValue={values.title ?? ""}
              className={inputClass}
            />
          </label>

          <label className={`${labelClass} md:col-span-2`}>
            URL *
            <input
              name="url"
              type="url"
              required
              maxLength={2048}
              placeholder="https://"
              defaultValue={values.url ?? ""}
              className={inputClass}
            />
          </label>

          <label className={labelClass}>
            Source type *
            <select
              name="sourceType"
              required
              defaultValue={values.sourceType ?? "official"}
              className={inputClass}
            >
              {Object.entries(SOURCE_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label className={labelClass}>
            Publisher
            <input
              name="publisher"
              maxLength={240}
              defaultValue={values.publisher ?? ""}
              className={inputClass}
            />
          </label>

          <label className={labelClass}>
            Accessed on
            <input
              name="accessedAt"
              type="date"
              defaultValue={dateValue(values.accessedAt)}
              className={inputClass}
            />
          </label>

          <label className={`${labelClass} md:col-span-2`}>
            Reliability notes
            <textarea
              name="reliabilityNotes"
              rows={4}
              maxLength={2000}
              defaultValue={values.reliabilityNotes ?? ""}
              className={inputClass}
            />
          </label>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href="/admin/sources"
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </Link>
        <button
          type="submit"
          className="rounded-lg bg-legal-navy px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

export function sourceTypeLabel(value?: string) {
  return (value && SOURCE_TYPE_LABELS[value]) || value || "—";
}
