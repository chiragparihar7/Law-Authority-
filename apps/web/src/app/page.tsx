import Link from "next/link";
import {
  BookOpen,
  Landmark,
  Scale,
  Search,
  BookMarked,
  ArrowUpRight,
} from "lucide-react";
const features = [
  {
    icon: Landmark,
    title: "Acts & Sections",
    text: "Browse legislation with jurisdiction and source details.",
    href: "/acts",
  },
  {
    icon: Scale,
    title: "Judgments",
    text: "Discover decisions and review the source judgment.",
    href: "/judgments",
  },
  {
    icon: BookOpen,
    title: "Legal Articles",
    text: "Read educational explainers and practical legal guides.",
    href: "/articles",
  },
  {
    icon: BookMarked,
    title: "Legal Dictionary",
    text: "Understand common legal terminology in plain language.",
    href: "/legal-dictionary",
  },
];
export default function HomePage() {
  return (
    <div>
      <section className="bg-gradient-to-br from-legal-navy via-[#174b6b] to-[#1687c5] text-white">
        <div className="container-page grid gap-12 py-16 md:grid-cols-[1.2fr_.8fr] md:items-center md:py-24">
          <div>
            <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold tracking-wide">
              LEGAL KNOWLEDGE PLATFORM
            </span>
            <h1 className="mt-6 max-w-3xl text-4xl font-black leading-tight tracking-tight md:text-6xl">
              Understand the law.{" "}
              <span className="text-sky-200">Find clarity.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-100 md:text-lg">
              Explore legal information, legislation, judgments and concepts
              through a clearer, source-aware research experience.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/articles"
                className="rounded-xl bg-white px-5 py-3 font-bold text-legal-navy hover:bg-sky-50"
              >
                Explore legal guides{" "}
                <ArrowUpRight className="ml-2 inline h-4 w-4" />
              </Link>
              <Link
                href="/acts"
                className="rounded-xl border border-white/40 px-5 py-3 font-bold text-white hover:bg-white/10"
              >
                Browse legislation
              </Link>
            </div>
            <p className="mt-5 text-xs text-sky-100">
              Educational information only—not a substitute for advice from a
              qualified advocate.
            </p>
          </div>
          <div className="rounded-3xl border border-white/20 bg-white/10 p-5 shadow-2xl backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-legal-blue">
                <Search />
              </span>
              <div>
                <p className="font-bold">Start your research</p>
                <p className="text-sm text-sky-100">
                  Choose a collection to explore
                </p>
              </div>
            </div>
            <div className="mt-5 grid gap-3">
              {features.map((f) => (
                <Link
                  key={f.href}
                  href={f.href}
                  className="flex items-center gap-3 rounded-xl bg-white p-4 text-legal-navy transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <f.icon className="h-5 w-5 shrink-0 text-legal-blue" />
                  <span className="flex-1">
                    <span className="block font-bold">{f.title}</span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                      {f.text}
                    </span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-slate-400" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="container-page py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-[.18em] text-legal-blue">
            Built for discovery
          </p>
          <h2 className="mt-2 text-3xl font-extrabold text-legal-navy">
            A clearer way to explore legal knowledge
          </h2>
          <p className="mt-3 leading-7 text-slate-600">
            Organize legal material by content type, make sources visible, and
            support an editorial workflow that can keep information reviewed and
            up to date.
          </p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              n: "01",
              t: "Discover",
              d: "Browse organized collections and search across legal content.",
            },
            {
              n: "02",
              t: "Verify",
              d: "Use official links and source information to check current law.",
            },
            {
              n: "03",
              t: "Understand",
              d: "Read plain-language educational material with clear limits.",
            },
          ].map((x) => (
            <div
              key={x.n}
              className="rounded-2xl border border-legal-border bg-white p-6 shadow-soft"
            >
              <div className="text-sm font-black text-legal-blue">{x.n}</div>
              <h3 className="mt-3 text-xl font-bold text-legal-navy">{x.t}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{x.d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
