import { useState } from "react";
import { statusRailColor } from "./StatusBadge";
import PriorityTag from "./PriorityTag";
import { formatDate, isOverdue, initials } from "../utils/date";

const STATUS_OPTIONS = [
  { value: "TODO", label: "To do" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "DONE", label: "Done" },
];

export default function TaskCard({ task, canManage, canChangeStatus, onEdit, onDelete, onStatusChange }) {
  const [changing, setChanging] = useState(false);
  const overdue = isOverdue(task.dueDate, task.status);

  return (
    <div
      className={`rounded-lg border-l-[3px] ${statusRailColor(task.status, overdue)} bg-white p-4 shadow-card`}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-sm font-medium text-ink">{task.title}</h4>
        <PriorityTag priority={task.priority} />
      </div>

      {task.description && (
        <p className="mt-1 line-clamp-2 text-xs text-slate-muted">{task.description}</p>
      )}

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {task.assignee ? (
            <div
              title={task.assignee.name}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-ink font-mono text-[10px] font-medium text-white"
            >
              {initials(task.assignee.name)}
            </div>
          ) : (
            <span className="text-xs text-slate-muted">Unassigned</span>
          )}
        </div>
        <span className={`font-mono text-xs ${overdue ? "text-signal-overdue font-medium" : "text-slate-muted"}`}>
          {formatDate(task.dueDate)}
        </span>
      </div>

      {(canChangeStatus || canManage) && (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
          {canChangeStatus ? (
            <select
              value={task.status}
              disabled={changing}
              onChange={async (e) => {
                setChanging(true);
                await onStatusChange(task, e.target.value);
                setChanging(false);
              }}
              className="rounded-md border border-gray-200 bg-white px-2 py-1 text-xs focus:border-ink focus:outline-none"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ) : (
            <span />
          )}

          <div className="flex gap-2">
            {canManage && (
              <>
                <button
                  onClick={() => onEdit(task)}
                  className="text-xs font-medium text-slate-muted hover:text-ink"
                >
                  Edit
                </button>
                <button
                  onClick={() => onDelete(task)}
                  className="text-xs font-medium text-slate-muted hover:text-signal-overdue"
                >
                  Delete
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
