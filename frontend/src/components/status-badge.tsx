import type { ProductStatus } from "@/lib/api";

const STATUS_CONFIG: Record<ProductStatus, { bg: string; dot: string }> = {
  idea: { bg: "bg-violet-50 text-violet-700 ring-violet-200", dot: "bg-violet-500" },
  building: { bg: "bg-amber-50 text-amber-700 ring-amber-200", dot: "bg-amber-500" },
  launched: { bg: "bg-emerald-50 text-emerald-700 ring-emerald-200", dot: "bg-emerald-500" },
  archived: { bg: "bg-slate-50 text-slate-500 ring-slate-200", dot: "bg-slate-400" },
};

export default function StatusBadge({ status }: { status: ProductStatus }) {
  const config = STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ring-1 ring-inset ${config.bg}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {status}
    </span>
  );
}
