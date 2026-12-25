import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppShell from "../components/AppShell";
import StatusBadge from "../components/StatusBadge";
import { api } from "../api/client";
import { formatDate } from "../utils/date";
import { useAuth } from "../context/AuthContext";

function StatCard({ label, value, accent }) {
  return (
    <div className={`rounded-lg border-l-[3px] ${accent} bg-white p-5 shadow-card`}>
      <p className="font-mono text-xs uppercase tracking-wide text-slate-muted">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold text-ink">{value}</p>
    </div>
  );
}

function TaskRow({ task }) {
  return (
    <Link
      to={`/projects/${task.project?.id}`}
      className="flex items-center justify-between gap-3 border-b border-gray-100 py-3 last:border-0 hover:bg-gray-50 -mx-2 px-2 rounded"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-ink">{task.title}</p>
        <p className="truncate text-xs text-slate-muted">{task.project?.name}</p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="font-mono text-xs text-slate-muted">{formatDate(task.dueDate)}</span>
        <StatusBadge status={task.status} />
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/dashboard")
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <AppShell>
      <h1 className="font-display text-2xl font-semibold text-ink">
        Hey {user?.name?.split(" ")[0]}
      </h1>
      <p className="mt-1 text-sm text-slate-muted">Here's where things stand across your projects.</p>

      {error && <p className="mt-6 text-sm text-signal-overdue">{error}</p>}

      {data && (
        <>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatCard label="Projects" value={data.projectCount} accent="border-ink" />
            <StatCard label="Assigned to me" value={data.assignedToMe.total} accent="border-signal-progress" />
            <StatCard label="Overdue" value={data.overdue.length} accent="border-signal-overdue" />
            <StatCard label="Done" value={data.assignedToMe.byStatus.DONE} accent="border-signal-done" />
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-lg bg-white p-5 shadow-card">
              <h2 className="font-display text-sm font-semibold text-ink">Overdue</h2>
              {data.overdue.length === 0 ? (
                <p className="mt-3 text-sm text-slate-muted">Nothing overdue. Good pace.</p>
              ) : (
                <div className="mt-2">
                  {data.overdue.map((t) => (
                    <TaskRow key={t.id} task={t} />
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg bg-white p-5 shadow-card">
              <h2 className="font-display text-sm font-semibold text-ink">Due in the next 7 days</h2>
              {data.dueSoon.length === 0 ? (
                <p className="mt-3 text-sm text-slate-muted">Nothing due soon.</p>
              ) : (
                <div className="mt-2">
                  {data.dueSoon.map((t) => (
                    <TaskRow key={t.id} task={t} />
                  ))}
                </div>
              )}
            </div>
          </div>

          {data.projectCount === 0 && (
            <div className="mt-8 rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center">
              <p className="text-sm text-slate-muted">
                You're not on any projects yet.{" "}
                <Link to="/projects" className="font-medium text-ink hover:underline">
                  Create one
                </Link>{" "}
                to get started.
              </p>
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}
