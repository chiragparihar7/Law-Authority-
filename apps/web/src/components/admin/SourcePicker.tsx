import Link from "next/link";
import { adminApi } from "@/lib/admin-api";

export type SourceOption = {
  _id: string;
  title: string;
  url: string;
  publisher?: string;
  sourceType?: string;
};

/**
 * Checkbox list of citation sources for the article forms.
 *
 * It renders a hidden `sourcesLoaded` marker only when the list loaded, so
 * the server action can tell "no sources selected" apart from "the picker
 * failed to load" and never wipes an article's sources by accident.
 */
export async function SourcePicker({
  selected = [],
}: {
  selected?: Array<SourceOption | string>;
}) {
  const result = await adminApi<SourceOption[]>("/admin/sources?limit=100");

  const selectedIds = new Set(
    selected.map((item) => (typeof item === "string" ? item : item._id)),
  );

  if (!result.ok || !Array.isArray(result.data)) {
    return (
      <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Sources could not be loaded ({result.message ?? "API error"}). Existing
        sources are kept unchanged when you save.
      </p>
    );
  }

  // Keep already-selected sources visible even if they fall outside the
  // first page of results.
  const options = [...result.data];
  for (const item of selected) {
    if (typeof item !== "string" && !options.some((option) => option._id === item._id)) {
      options.unshift(item);
    }
  }

  return (
    <div>
      <input type="hidden" name="sourcesLoaded" value="1" />

      {options.length === 0 ? (
        <p className="text-sm text-slate-500">
          No sources yet.{" "}
          <Link href="/admin/sources/new" className="font-semibold underline">
            Add a source
          </Link>{" "}
          first; an article needs at least one source before it can be published.
        </p>
      ) : (
        <fieldset>
          <legend className="sr-only">Sources</legend>
          <ul className="max-h-72 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-3">
            {options.map((source) => (
              <li key={source._id}>
                <label className="flex cursor-pointer items-start gap-3 rounded-md px-2 py-1.5 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    name="sources"
                    value={source._id}
                    defaultChecked={selectedIds.has(source._id)}
                    className="mt-1"
                  />
                  <span className="min-w-0 text-sm">
                    <span className="block font-medium text-slate-800">{source.title}</span>
                    <span className="block break-all text-xs text-slate-500">
                      {source.publisher ? `${source.publisher} · ` : ""}
                      {source.url}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-500">
            Missing a source?{" "}
            <Link href="/admin/sources/new" className="font-semibold underline">
              Add it
            </Link>{" "}
            and reload this page. At least one source is required to publish.
          </p>
        </fieldset>
      )}
    </div>
  );
}

/** Read the picker's selection; undefined when the picker did not load. */
export function readSourceSelection(formData: FormData): string[] | undefined {
  if (formData.get("sourcesLoaded") !== "1") return undefined;
  return [
    ...new Set(
      formData
        .getAll("sources")
        .map((value) => String(value))
        .filter((value) => /^[a-f\d]{24}$/i.test(value)),
    ),
  ];
}
