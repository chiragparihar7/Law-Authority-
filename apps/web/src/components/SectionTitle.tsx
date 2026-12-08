export function SectionTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-legal-blue">
        {eyebrow ?? "LawAuthority"}
      </p>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-legal-navy md:text-3xl">
        {title}
      </h2>
      {description && (
        <p className="mt-3 leading-7 text-slate-600">{description}</p>
      )}
    </div>
  );
}
