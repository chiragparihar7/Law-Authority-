type SectionTitleProps = {
  title: string;
  description?: string;
};

export default function SectionTitle({
  title,
  description,
}: SectionTitleProps) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        {title}
      </h1>

      {description && (
        <p className="mt-2 text-sm text-slate-600">
          {description}
        </p>
      )}
    </div>
  );
}