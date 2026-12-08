"use client";
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container-page py-24 text-center">
      <h1 className="text-2xl font-bold text-legal-navy">
        Something went wrong
      </h1>
      <p className="mt-2 text-slate-600">Please try again.</p>
      <button
        onClick={() => reset()}
        className="mt-5 rounded-lg bg-legal-blue px-4 py-2 font-bold text-white"
      >
        Retry
      </button>
    </div>
  );
}
