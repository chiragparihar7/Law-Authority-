import Link from "next/link";
export default function NotFound() {
  return (
    <div className="container-page py-24 text-center">
      <p className="text-sm font-bold text-legal-blue">404</p>
      <h1 className="mt-2 text-3xl font-extrabold text-legal-navy">
        Page not found
      </h1>
      <p className="mt-3 text-slate-600">
        The page may have moved or is not available.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-lg bg-legal-blue px-5 py-3 font-bold text-white"
      >
        Return home
      </Link>
    </div>
  );
}
