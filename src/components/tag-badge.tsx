export function TagBadge({ name }: { name: string }) {
  return (
    <span className="border-evergreen/25 bg-evergreen-soft text-evergreen inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium">
      {name}
    </span>
  );
}
