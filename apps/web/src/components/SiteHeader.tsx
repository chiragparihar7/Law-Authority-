import Link from "next/link";
const links = [
  { href: "/articles", label: "Articles" },
  { href: "/acts", label: "Acts & Sections" },
  { href: "/judgments", label: "Judgments" },
  { href: "/legal-dictionary", label: "Legal Dictionary" },
];
export function SiteHeader() {
  return (
    <header className="border-b border-legal-border bg-white">
      <div className="container-page flex min-h-18 items-center justify-between gap-6 py-4">
        <Link href="/" className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-legal-navy text-sm font-black text-white">
            LA
          </span>
          <span>
            <span className="block text-lg font-extrabold tracking-tight text-legal-navy">
              LawAuthority
            </span>
            <span className="block text-xs text-slate-500">
              Legal knowledge. Clearer decisions.
            </span>
          </span>
        </Link>
        <nav className="hidden flex-wrap items-center gap-5 text-sm font-semibold text-slate-600 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition hover:text-legal-blue"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/login"
          className="rounded-lg bg-legal-blue px-4 py-2.5 text-sm font-bold text-white hover:bg-sky-700"
        >
          Sign in
        </Link>
      </div>
    </header>
  );
}
