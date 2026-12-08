export default function Loading() {
  return (
    <div className="container-page py-20">
      <div className="h-8 w-56 animate-pulse rounded bg-slate-200" />
      <div className="mt-5 h-4 max-w-xl animate-pulse rounded bg-slate-100" />
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-40 animate-pulse rounded-2xl bg-white shadow"
          />
        ))}
      </div>
    </div>
  );
}
