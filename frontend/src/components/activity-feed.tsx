import type { Activity } from "@/lib/api";

const TYPE_CONFIG: Record<string, { label: string; icon: string; color: string }> = {
  product_created: { label: "Created product", icon: "M12 4v16m8-8H4", color: "bg-indigo-100 text-indigo-600" },
  status_changed: { label: "Changed status", icon: "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15", color: "bg-amber-100 text-amber-600" },
  milestone_added: { label: "Added milestone", icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2", color: "bg-blue-100 text-blue-600" },
  milestone_completed: { label: "Completed milestone", icon: "M5 13l4 4L19 7", color: "bg-emerald-100 text-emerald-600" },
  product_deleted: { label: "Deleted product", icon: "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16", color: "bg-red-100 text-red-600" },
};

function formatMeta(type: string, metaStr: string): string {
  try {
    const meta = JSON.parse(metaStr);
    switch (type) {
      case "product_created":
      case "product_deleted":
        return meta.name || "";
      case "status_changed":
        return `${meta.from} → ${meta.to}`;
      case "milestone_added":
      case "milestone_completed":
        return meta.title || "";
      default:
        return "";
    }
  } catch {
    return "";
  }
}

function timeAgo(dateStr: string): string {
  const seconds = Math.floor(
    (Date.now() - new Date(dateStr).getTime()) / 1000
  );
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function ActivityFeed({
  activities,
}: {
  activities: Activity[];
}) {
  if (activities.length === 0) {
    return (
      <div className="card p-8 text-center">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-slate-100 mb-3">
          <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p className="text-sm text-slate-400">No activity yet</p>
      </div>
    );
  }

  return (
    <div className="card divide-y divide-slate-100">
      {activities.map((a) => {
        const config = TYPE_CONFIG[a.type] || { label: a.type, icon: "M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z", color: "bg-slate-100 text-slate-500" };
        return (
          <div key={a.id} className="px-4 py-3 flex items-start gap-3">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${config.color}`}>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={config.icon} />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-slate-800">
                {config.label}
              </div>
              {formatMeta(a.type, a.metadata) && (
                <div className="text-xs text-slate-500 mt-0.5 truncate">
                  {formatMeta(a.type, a.metadata)}
                </div>
              )}
              <div className="text-[11px] text-slate-400 mt-1">
                {timeAgo(a.created_at)}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
