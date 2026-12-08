import Link from "next/link";

export type ActFormValues = {
  _id?: string;
  title: string;
  shortTitle?: string;
  slug: string;
  actNumber?: string;
  year?: number | string;
  jurisdiction: "central" | "state" | "union_territory";
  state?: string;
  status: "draft" | "published" | "archived";
  officialSourceUrl?: string;
  enactmentDate?: string;
  effectiveFrom?: string;
  sourceAccessedAt?: string;
  notes?: string;
};

type ActFormProps = {
  initialValues?: Partial<ActFormValues>;
  action: (formData: FormData) => void | Promise<void>;
  submitLabel: string;
};

function dateValue(value?: string | Date | null) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

const inputClass =
  "mt-2 w-full rounded-lg border border-legal-border bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-legal-gold focus:ring-2 focus:ring-legal-gold/20";

const labelClass = "block text-sm font-semibold text-legal-navy";

export function ActForm({
  initialValues = {},
  action,
  submitLabel,
}: ActFormProps) {
  const act = {
    title: "",
    shortTitle: "",
    slug: "",
    actNumber: "",
    year: "",
    jurisdiction: "central" as const,
    state: "",
    status: "draft" as const,
    officialSourceUrl: "",
    enactmentDate: "",
    effectiveFrom: "",
    sourceAccessedAt: "",
    notes: "",
    ...initialValues,
  };

  return (
    <form action={action} className="space-y-8">
      {act._id && <input type="hidden" name="id" value={act._id} />}

      <section className="rounded-xl border border-legal-border bg-white p-5 sm:p-7">
        <h2 className="text-lg font-bold text-legal-navy">
          Act information
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Add the official title and identifying details of the legislation.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          <label className={`${labelClass} md:col-span-2`}>
            Official title *
            <input
              name="title"
              required
              maxLength={240}
              defaultValue={act.title}
              className={inputClass}
              placeholder="e.g. The Indian Contract Act, 1872"
            />
          </label>

          <label className={labelClass}>
            Short title
            <input
              name="shortTitle"
              maxLength={120}
              defaultValue={act.shortTitle}
              className={inputClass}
              placeholder="Commonly used title"
            />
          </label>

          <label className={labelClass}>
            URL slug *
            <input
              name="slug"
              required
              maxLength={240}
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              defaultValue={act.slug}
              className={inputClass}
              placeholder="indian-contract-act-1872"
              aria-describedby="slug-help"
            />
            <span
              id="slug-help"
              className="mt-1 block font-normal text-slate-500"
            >
              Lowercase letters, numbers and hyphens only.
            </span>
          </label>

          <label className={labelClass}>
            Act number
            <input
              name="actNumber"
              defaultValue={act.actNumber}
              className={inputClass}
              placeholder="e.g. Act 9 of 1872"
            />
          </label>

          <label className={labelClass}>
            Year
            <input
              name="year"
              type="number"
              min={1800}
              max={2200}
              defaultValue={act.year}
              className={inputClass}
              placeholder="e.g. 1872"
            />
          </label>
        </div>
      </section>

      <section className="rounded-xl border border-legal-border bg-white p-5 sm:p-7">
        <h2 className="text-lg font-bold text-legal-navy">
          Jurisdiction and publication
        </h2>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          <label className={labelClass}>
            Jurisdiction *
            <select
              name="jurisdiction"
              required
              defaultValue={act.jurisdiction}
              className={inputClass}
            >
              <option value="central">Central</option>
              <option value="state">State</option>
              <option value="union_territory">Union Territory</option>
            </select>
          </label>

          <label className={labelClass}>
            State / Union Territory
            <input
              name="state"
              defaultValue={act.state}
              className={inputClass}
              placeholder="e.g. Gujarat"
            />
          </label>

          <label className={labelClass}>
            Publication status *
            <select
              name="status"
              required
              defaultValue={act.status}
              className={inputClass}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
            <span className="mt-1 block font-normal text-slate-500">
              Only published Acts should appear on the public site.
            </span>
          </label>

          <label className={labelClass}>
            Official source URL
            <input
              name="officialSourceUrl"
              type="url"
              defaultValue={act.officialSourceUrl}
              className={inputClass}
              placeholder="https://..."
            />
          </label>
        </div>
      </section>

      <section className="rounded-xl border border-legal-border bg-white p-5 sm:p-7">
        <h2 className="text-lg font-bold text-legal-navy">
          Important dates and notes
        </h2>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          <label className={labelClass}>
            Enactment date
            <input
              name="enactmentDate"
              type="date"
              defaultValue={dateValue(act.enactmentDate)}
              className={inputClass}
            />
          </label>

          <label className={labelClass}>
            Effective from
            <input
              name="effectiveFrom"
              type="date"
              defaultValue={dateValue(act.effectiveFrom)}
              className={inputClass}
            />
          </label>

          <label className={labelClass}>
            Source accessed on
            <input
              name="sourceAccessedAt"
              type="date"
              defaultValue={dateValue(act.sourceAccessedAt)}
              className={inputClass}
            />
          </label>

          <label className={`${labelClass} md:col-span-3`}>
            Internal notes
            <textarea
              name="notes"
              rows={5}
              defaultValue={act.notes}
              className={inputClass}
              placeholder="Research notes, verification details or editorial guidance..."
            />
          </label>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link
          href="/admin/acts"
          className="rounded-lg border border-legal-border px-5 py-2.5 text-sm font-semibold text-legal-navy hover:bg-slate-50"
        >
          Cancel
        </Link>

        <button
          type="submit"
          className="rounded-lg bg-legal-navy px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-legal-navy/90"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}