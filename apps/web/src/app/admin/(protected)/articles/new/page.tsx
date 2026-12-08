
import Link from "next/link";
import { redirect } from "next/navigation";
import { adminApi } from "@/lib/admin-api";
import ArticleRichTextEditor from "@/components/admin/ArticleRichTextEditor";
import { SourcePicker, readSourceSelection } from "@/components/admin/SourcePicker";

type PageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

async function createArticle(formData: FormData) {
  "use server";

  const title = String(formData.get("title") ?? "").trim();
  const slug = String(formData.get("slug") ?? "")
    .trim()
    .toLowerCase();
  const excerpt = String(formData.get("excerpt") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const tagsValue = String(formData.get("tags") ?? "");
  const seoTitle = String(formData.get("seoTitle") ?? "").trim();
  const seoDescription = String(
    formData.get("seoDescription") ?? ""
  ).trim();
  const canonicalUrl = String(formData.get("canonicalUrl") ?? "").trim();
  const submitAction = String(
    formData.get("submitAction") ?? "draft"
  );

  function fail(message: string): never {
    redirect(
      `/admin/articles/new?error=${encodeURIComponent(message)}`
    );
  }

  if (!title) fail("Article title is required.");
  if (title.length > 180) {
    fail("Title must be 180 characters or fewer.");
  }

  if (!slug) fail("Article slug is required.");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    fail(
      "Slug must contain lowercase letters, numbers, and single hyphens only."
    );
  }

  if (!excerpt) fail("Article excerpt is required.");
  if (excerpt.length > 400) {
    fail("Excerpt must be 400 characters or fewer.");
  }

  if (
    !body ||
    body === "<p></p>" ||
    body.replace(/<[^>]*>/g, "").trim() === ""
  ) {
    fail("Article content is required.");
  }

  if (seoTitle.length > 70) {
    fail("SEO title must be 70 characters or fewer.");
  }

  if (seoDescription.length > 170) {
    fail("SEO description must be 170 characters or fewer.");
  }

  if (canonicalUrl) {
    let validUrl = false;
    try {
      const url = new URL(canonicalUrl);
      validUrl = url.protocol === "http:" || url.protocol === "https:";
    } catch {
      validUrl = false;
    }
    if (!validUrl) fail("Enter a valid http or https canonical URL.");
  }

  if (!["draft", "in_review"].includes(submitAction)) {
    fail("Invalid submission action.");
  }

  const tags = [
    ...new Set(
      tagsValue
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean)
    ),
  ];

  const payload = {
    title,
    slug,
    excerpt,
    body,
    ...(category ? { category } : {}),
    tags,
    ...(seoTitle ? { seoTitle } : {}),
    ...(seoDescription ? { seoDescription } : {}),
    ...(canonicalUrl ? { canonicalUrl } : {}),
    sources: readSourceSelection(formData) ?? [],
    status: submitAction === "in_review" ? "in_review" : "draft",
  };

  try {
    const result = await adminApi<unknown>("/admin/articles", {
      method: "POST",
      body: payload,
    });

    if (!result.ok) {
      fail(result.message ?? "Unable to create the article.");
    }
  } catch (error) {
    // Next.js redirects are implemented using a thrown control-flow error.
    // Re-throw redirects rather than catching them as API errors.
    if (
      error &&
      typeof error === "object" &&
      "digest" in error &&
      typeof error.digest === "string" &&
      error.digest.startsWith("NEXT_REDIRECT")
    ) {
      throw error;
    }

    fail(
      error instanceof Error
        ? error.message
        : "Unable to create the article. Please try again."
    );
  }

  redirect("/admin/articles");
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function SlugField() {
  return (
    <div>
      <label
        htmlFor="slug"
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        URL Slug *
      </label>

      <input
        id="slug"
        name="slug"
        required
        pattern="[a-z0-9]+(-[a-z0-9]+)*"
        title="Use lowercase letters, numbers, and hyphens."
        placeholder="understanding-property-registration-gujarat"
        className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />

      <p className="mt-1 text-xs text-slate-500">
        Use a short, descriptive URL with lowercase letters and hyphens.
      </p>
    </div>
  );
}

export default async function NewArticlePage({
  searchParams,
}: PageProps) {
  const params = await searchParams;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Create Article
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Create and format a legal article for LawAuthority.
          </p>
        </div>

        <Link
          href="/admin/articles"
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Back to Articles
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

      <form action={createArticle} className="space-y-6">
        <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Article Information
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter the title and summary that readers will see.
            </p>
          </div>

          <div>
            <label
              htmlFor="title"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Article Title *
            </label>

            <input
              id="title"
              name="title"
              required
              maxLength={180}
              placeholder="Understanding Property Registration in Gujarat"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <p className="mt-1 text-xs text-slate-500">
              Maximum 180 characters.
            </p>
          </div>

          <SlugField />

          <div>
            <label
              htmlFor="excerpt"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Article Excerpt *
            </label>

            <textarea
              id="excerpt"
              name="excerpt"
              required
              maxLength={400}
              rows={3}
              placeholder="Summarize the key information covered in this legal article..."
              className="w-full resize-y rounded-lg border border-slate-300 px-4 py-3 text-sm leading-6 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <p className="mt-1 text-xs text-slate-500">
              Maximum 400 characters.
            </p>
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Article Body *
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Format your content with headings, lists, links, tables,
              images, alignment, colors, and other editor tools.
            </p>
          </div>

          <ArticleRichTextEditor
            name="body"
            required
            placeholder="Start writing your legal article..."
          />
        </section>

        <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Categories and Tags
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Organize the article for browsing and discovery.
            </p>
          </div>

          <div>
            <label
              htmlFor="category"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Category ID
            </label>

            <input
              id="category"
              name="category"
              placeholder="Enter an existing MongoDB category ID"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <p className="mt-1 text-xs text-slate-500">
              Leave blank if the article does not have a category. This
              field expects the category ID, not its name.
            </p>
          </div>

          <div>
            <label
              htmlFor="tags"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Tags
            </label>

            <input
              id="tags"
              name="tags"
              placeholder="property law, registration, Gujarat"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <p className="mt-1 text-xs text-slate-500">
              Separate tags with commas. Tags will be stored in lowercase.
            </p>
          </div>
        </section>

        <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Sources
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Official or reliable sources this article relies on. The legal
              reviewer checks them, and at least one is required to publish.
            </p>
          </div>

          <SourcePicker />
        </section>

        <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Search Engine Optimization
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Customize the article metadata used by search engines.
            </p>
          </div>

          <div>
            <label
              htmlFor="seoTitle"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              SEO Title
            </label>

            <input
              id="seoTitle"
              name="seoTitle"
              maxLength={70}
              placeholder="SEO-friendly title"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <p className="mt-1 text-xs text-slate-500">
              Maximum 70 characters.
            </p>
          </div>

          <div>
            <label
              htmlFor="seoDescription"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              SEO Description
            </label>

            <textarea
              id="seoDescription"
              name="seoDescription"
              maxLength={170}
              rows={3}
              placeholder="Describe the article in a concise search result summary..."
              className="w-full resize-y rounded-lg border border-slate-300 px-4 py-3 text-sm leading-6 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <p className="mt-1 text-xs text-slate-500">
              Maximum 170 characters.
            </p>
          </div>

          <div>
            <label
              htmlFor="canonicalUrl"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Canonical URL (optional)
            </label>

            <input
              id="canonicalUrl"
              name="canonicalUrl"
              type="url"
              maxLength={2048}
              placeholder="https://..."
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <p className="mt-1 text-xs text-slate-500">
              Leave empty to use this article&apos;s own URL.
            </p>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/admin/articles"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </Link>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="submit"
              name="submitAction"
              value="draft"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Save as Draft
            </button>

            <button
              type="submit"
              name="submitAction"
              value="in_review"
              className="inline-flex items-center justify-center rounded-lg bg-[#0e2238] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#193b5c]"
            >
              Submit for Review
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
