interface CategoryBadgeProps {
  name?: string | null;
  color?: string | null;
}

export function CategoryBadge({ name, color }: CategoryBadgeProps) {
  if (!name) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-amber-400 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
        Sem categoria
      </span>
    );
  }
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700">
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color ?? '#94A3B8' }} />
      <span className="truncate">{name}</span>
    </span>
  );
}
