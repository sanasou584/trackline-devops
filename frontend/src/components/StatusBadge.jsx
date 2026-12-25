const STATUS_CONFIG = {
  TODO: { label: "To do", dot: "bg-signal-todo", text: "text-slate-muted" },
  IN_PROGRESS: { label: "In progress", dot: "bg-signal-progress", text: "text-amber-700" },
  DONE: { label: "Done", dot: "bg-signal-done", text: "text-emerald-700" },
};

export default function StatusBadge({ status, overdue = false }) {
  if (overdue) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-mono font-medium text-signal-overdue">
        <span className="h-1.5 w-1.5 rounded-full bg-signal-overdue animate-pulse" />
        Overdue
      </span>
    );
  }

  const config = STATUS_CONFIG[status] || STATUS_CONFIG.TODO;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-mono font-medium ${config.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

export function statusRailColor(status, overdue) {
  if (overdue) return "border-signal-overdue";
  if (status === "IN_PROGRESS") return "border-signal-progress";
  if (status === "DONE") return "border-signal-done";
  return "border-signal-todo";
}
