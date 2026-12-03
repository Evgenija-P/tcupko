export function SumRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-4">
      <p className="flex-1 text-sm">{label}</p>
      <p className="font-medium whitespace-nowrap">{value}</p>
    </div>
  );
}
