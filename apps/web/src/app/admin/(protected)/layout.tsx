
import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/admin-auth";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const admin = await requireAdmin();

  return (
    <div className="container-page grid gap-8 py-10 md:grid-cols-[220px_1fr]">
      <aside className="h-fit rounded-2xl border border-legal-border bg-white p-5">
        <p className="font-extrabold text-legal-navy">
          Admin workspace
        </p>

        <p className="mt-2 break-words text-xs text-slate-500">
          Signed in as {admin.email}
        </p>

        <nav className="mt-4 grid gap-3 text-sm font-semibold text-slate-600">
          <Link className="hover:text-legal-navy" href="/admin">
            Overview
          </Link>
          <Link className="hover:text-legal-navy" href="/admin/articles">
            Articles
          </Link>
          <Link className="hover:text-legal-navy" href="/admin/acts">
            Acts
          </Link>
          <Link className="hover:text-legal-navy" href="/admin/judgments">
            Judgments
          </Link>
          <Link className="hover:text-legal-navy" href="/admin/terms">
            Legal terms
          </Link>
          <Link className="hover:text-legal-navy" href="/admin/sources">
            Sources
          </Link>
        </nav>

        <form action="/api/admin/logout" method="POST" className="mt-5">
          <button
            type="submit"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Sign out
          </button>
        </form>

        <p className="mt-5 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">
          Admin access is checked on the server. Individual API routes
          must also enforce authorization.
        </p>
      </aside>

      <section className="min-w-0">{children}</section>
    </div>
  );
}
