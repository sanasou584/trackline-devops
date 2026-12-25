const PRIORITY_CONFIG = {
  LOW: "text-slate-muted",
  MEDIUM: "text-ink-light",
  HIGH: "text-signal-overdue",
};

export default function PriorityTag({ priority }) {
  return (
    <span className={`font-mono text-[11px] uppercase tracking-wide ${PRIORITY_CONFIG[priority] || ""}`}>
      {priority}
    </span>
  );
}
