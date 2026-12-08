import Link from "next/link";
export function SiteFooter() {
  return (
    <footer className="mt-20 bg-legal-navy text-slate-200">
      <div className="container-page grid gap-8 py-10 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <div className="text-lg font-extrabold text-white">LawAuthority</div>
          <p className="mt-3 max-w-md text-sm leading-6 text-slate-300">
            A legal information and research platform designed to make legal
            materials easier to discover and understand.
          </p>
        </div>
        <div>
          <h2 className="font-bold text-white">Explore</h2>
          <div className="mt-3 grid gap-2 text-sm">
            <Link href="/articles">Legal articles</Link>
            <Link href="/acts">Acts and sections</Link>
            <Link href="/judgments">Judgments</Link>
          </div>
        </div>
        <div>
          <h2 className="font-bold text-white">Important</h2>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            Content is for general information, not legal advice. Verify current
            law and consult a qualified advocate for advice about a specific
            matter.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} LawAuthority. Verify sources before relying
        on legal information.
      </div>
    </footer>
  );
}
