
import Link from "next/link";
import { redirect } from "next/navigation";
import { adminApi } from "@/lib/admin-api";
import { SectionTitle } from "@/components/SectionTitle";
import ArticleRichTextEditor from "@/components/admin/ArticleRichTextEditor";
import { WorkflowPanel } from "@/components/admin/WorkflowPanel";
import {
  SourcePicker,
  readSourceSelection,
  type SourceOption,
} from "@/components/admin/SourcePicker";
import { requireAdmin } from "@/lib/admin-auth";
import type { ContentStatus } from "@/lib/content-status";

type Article = {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  category?: string | { _id: string; name?: string } | null;
  tags?: string[];
  status: ContentStatus;
  contentVersion?: number;
  approval?: { contentVersion: number; approvedAt: string };
  lastReview?: {
    decision: "approved" | "rejected";
    reason?: string;
    decidedAt: string;
  };
  submittedForReviewAt?: string;
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  sources?: Array<SourceOption | string>;
};

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; workflow?: string; saved?: string }>;
};

async function updateArticle(formData: FormData) {
  "use server";

  const id = String(formData.get("id") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  const excerpt = String(formData.get("excerpt") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const tags = String(formData.get("tags") ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const seoTitle = String(formData.get("seoTitle") ?? "").trim();
  const seoDescription = String(formData.get("seoDescription") ?? "").trim();
  const canonicalUrl = String(formData.get("canonicalUrl") ?? "").trim();

  if (!id || !title || !slug || !excerpt || !body) {
    redirect(
      `/admin/articles/${encodeURIComponent(id)}?error=${encodeURIComponent(
        "Please complete all required fields.",
      )}`,
    );
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    redirect(
      `/admin/articles/${encodeURIComponent(id)}?error=${encodeURIComponent(
        "Use lowercase letters, numbers and hyphens in the slug.",
      )}`,
    );
  }

  if (canonicalUrl) {
    try {
      const url = new URL(canonicalUrl);

      if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("Invalid protocol");
      }
    } catch {
      redirect(
        `/admin/articles/${encodeURIComponent(id)}?error=${encodeURIComponent(
          "Enter a valid canonical URL.",
        )}`,
      );
    }
  }

  const result = await adminApi<unknown>(
    `/admin/articles/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: {
        title,
        slug,
        excerpt,
        body,
        category: category || null,
        tags,
        seoTitle: seoTitle || undefined,
        seoDescription: seoDescription || undefined,
        canonicalUrl: canonicalUrl || "",
        // Omitted when the picker failed to load, so sources are kept.
        sources: readSourceSelection(formData),
      },
    },
  );

  if (!result.ok) {
    redirect(
      `/admin/articles/${encodeURIComponent(id)}?error=${encodeURIComponent(
        result.message ?? "Unable to update the article.",
      )}`,
    );
  }

  redirect(`/admin/articles/${encodeURIComponent(id)}?saved=1`);
}

export default async function EditArticlePage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const query = await searchParams;
  const admin = await requireAdmin();

  const result = await adminApi<Article>(
    `/admin/articles/${encodeURIComponent(id)}`,
  );

  const article = result.data;

  if (result.status === 404) {
    return (
      <div className="space-y-4">
        <SectionTitle
          eyebrow="Content management"
          title="Article not found"
          description="The requested article could not be found."
        />
        <Link href="/admin/articles" className="text-sm underline">
          Back to articles
        </Link>
      </div>
    );
  }

  if (!result.ok || !article) {
    return (
      <div className="space-y-4">
        <SectionTitle
          eyebrow="Content management"
          title="Unable to load article"
          description={
            result.message ?? "Please check the API connection and try again."
          }
        />
        <Link href="/admin/articles" className="text-sm underline">
          Back to articles
        </Link>
      </div>
    );
  }

  const categoryId =
    typeof article.category === "string"
      ? article.category
      : article.category?._id ?? "";

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <SectionTitle
          eyebrow="Content management"
          title="Edit article"
          description="Update the article's content, classification, and SEO metadata."
        />

        <Link
          href="/admin/articles"
          className="inline-flex shrink-0 items-center justify-center rounded-lg border border-legal-border bg-white px-4 py-2.5 text-sm font-semibold text-legal-navy hover:bg-slate-50"
        >
          ← Back to articles
        </Link>
      </div>

      {query.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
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
        contentType="articles"
        item={article}
        role={admin.role}
        returnTo={`/admin/articles/${article._id}`}
        notice={query.workflow}
      />

      <form action={updateArticle} className="space-y-6">
        <input type="hidden" name="id" value={article._id} />

        <section className="space-y-5 rounded-xl border border-legal-border bg-white p-6">
          <div>
            <h2 className="text-lg font-semibold text-legal-navy">
              Article details
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Update the title, URL, summary, and article body.
            </p>
          </div>

          <div>
            <label
              htmlFor="title"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Article title *
            </label>
            <input
              id="title"
              name="title"
              type="text"
              required
              maxLength={200}
              defaultValue={article.title}
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-legal-navy"
            />
          </div>

          <div>
            <label
              htmlFor="slug"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              URL slug *
            </label>
            <input
              id="slug"
              name="slug"
              type="text"
              required
              maxLength={200}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              defaultValue={article.slug}
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-legal-navy"
            />
            <p className="mt-2 text-xs text-slate-500">
              Use lowercase letters, numbers, and hyphens.
            </p>
          </div>

          <div>
            <label
              htmlFor="excerpt"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Article excerpt *
            </label>
            <textarea
              id="excerpt"
              name="excerpt"
              required
              rows={3}
              maxLength={500}
              defaultValue={article.excerpt}
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-legal-navy"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Article content *
            </label>

            <ArticleRichTextEditor
              name="body"
              initialContent={article.body ?? ""}
              required
            />

            <p className="mt-2 text-xs text-slate-500">
              Use the formatting toolbar to add headings, lists, emphasis,
              quotations, and links.
            </p>
          </div>
        </section>

        <section className="space-y-5 rounded-xl border border-legal-border bg-white p-6">
          <div>
            <h2 className="text-lg font-semibold text-legal-navy">
              Classification
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Organize your article with its existing category and tags.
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
              defaultValue={categoryId}
              placeholder="Existing category ID (optional)"
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-legal-navy"
            />
            <p className="mt-2 text-xs text-slate-500">
              Leave blank if the article has no category.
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
              defaultValue={(article.tags ?? []).join(", ")}
              placeholder="property law, Gujarat"
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-legal-navy"
            />
            <p className="mt-2 text-xs text-slate-500">
              Separate tags with commas.
            </p>
          </div>
        </section>

        <section className="space-y-5 rounded-xl border border-legal-border bg-white p-6">
          <div>
            <h2 className="text-lg font-semibold text-legal-navy">
              Sources
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Official or reliable sources this article relies on. The legal
              reviewer checks them, and at least one is required to publish.
            </p>
          </div>

          <SourcePicker selected={article.sources ?? []} />
        </section>

        <section className="space-y-5 rounded-xl border border-legal-border bg-white p-6">
          <div>
            <h2 className="text-lg font-semibold text-legal-navy">
              Search engine optimization
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Update the metadata used for search previews.
            </p>
          </div>

          <div>
            <label
              htmlFor="seoTitle"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              SEO title
            </label>
            <input
              id="seoTitle"
              name="seoTitle"
              maxLength={200}
              defaultValue={article.seoTitle ?? ""}
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-legal-navy"
            />
          </div>

          <div>
            <label
              htmlFor="seoDescription"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Meta description
            </label>
            <textarea
              id="seoDescription"
              name="seoDescription"
              rows={3}
              maxLength={320}
              defaultValue={article.seoDescription ?? ""}
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-legal-navy"
            />
          </div>

          <div>
            <label
              htmlFor="canonicalUrl"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Canonical URL
            </label>
            <input
              id="canonicalUrl"
              name="canonicalUrl"
              type="url"
              defaultValue={article.canonicalUrl ?? ""}
              placeholder="https://example.com/articles/article-slug"
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-legal-navy"
            />
          </div>
        </section>

        <section className="rounded-xl border border-legal-border bg-white p-6">
          <p className="text-sm text-slate-500">
            Saving keeps the current status. Changing the title, summary, body or
            sources of an approved article withdraws its approval; published articles
            must be unpublished before their legal content can change.
          </p>

          <div className="mt-5 flex flex-col-reverse gap-3 border-t border-legal-border pt-5 sm:flex-row sm:justify-end">
            <Link
              href="/admin/articles"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>

            <button
              type="submit"
              className="rounded-lg bg-legal-navy px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
            >
              Save changes
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
