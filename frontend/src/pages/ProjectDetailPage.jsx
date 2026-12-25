import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import AppShell from "../components/AppShell";
import TaskCard from "../components/TaskCard";
import TaskFormModal from "../components/TaskFormModal";
import MembersPanel from "../components/MembersPanel";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

const COLUMNS = [
  { key: "TODO", label: "To do" },
  { key: "IN_PROGRESS", label: "In progress" },
  { key: "DONE", label: "Done" },
];

export default function ProjectDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState(null);
  const [error, setError] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [taskModal, setTaskModal] = useState(null); // null | {} (create) | task (edit)
  const [editingHeader, setEditingHeader] = useState(false);
  const [headerName, setHeaderName] = useState("");
  const [headerDescription, setHeaderDescription] = useState("");

  const isAdmin = project?.myRole === "ADMIN";

  const loadProject = () => {
    api
      .get(`/projects/${projectId}`)
      .then((data) => {
        setProject(data.project);
        setHeaderName(data.project.name);
        setHeaderDescription(data.project.description || "");
      })
      .catch((err) => setError(err.message));
  };

  const loadTasks = () => {
    api
      .get(`/projects/${projectId}/tasks`)
      .then((data) => setTasks(data.tasks))
      .catch((err) => setError(err.message));
  };

  useEffect(() => {
    loadProject();
    loadTasks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  const filteredTasks = useMemo(() => {
    if (!tasks) return [];
    return tasks.filter((t) => {
      if (assigneeFilter && t.assigneeId !== assigneeFilter) return false;
      if (overdueOnly) {
        if (!t.dueDate || t.status === "DONE") return false;
        if (new Date(t.dueDate) >= new Date()) return false;
      }
      return true;
    });
  }, [tasks, assigneeFilter, overdueOnly]);

  const grouped = useMemo(() => {
    const map = { TODO: [], IN_PROGRESS: [], DONE: [] };
    for (const t of filteredTasks) map[t.status]?.push(t);
    return map;
  }, [filteredTasks]);

  const handleStatusChange = async (task, status) => {
    try {
      await api.patch(`/tasks/${task.id}/status`, { status });
      loadTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteTask = async (task) => {
    if (!window.confirm(`Delete "${task.title}"? This can't be undone.`)) return;
    try {
      await api.delete(`/tasks/${task.id}`);
      loadTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveHeader = async () => {
    try {
      await api.put(`/projects/${projectId}`, {
        name: headerName,
        description: headerDescription || null,
      });
      setEditingHeader(false);
      loadProject();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteProject = async () => {
    if (!window.confirm(`Delete "${project.name}" and all of its tasks? This can't be undone.`)) return;
    try {
      await api.delete(`/projects/${projectId}`);
      navigate("/projects");
    } catch (err) {
      setError(err.message);
    }
  };

  if (error && !project) {
    return (
      <AppShell>
        <p className="text-sm text-signal-overdue">{error}</p>
      </AppShell>
    );
  }

  if (!project) {
    return (
      <AppShell>
        <p className="font-mono text-sm text-slate-muted">Loading…</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          {editingHeader ? (
            <div className="space-y-2">
              <input
                value={headerName}
                onChange={(e) => setHeaderName(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 font-display text-xl font-semibold text-ink focus:border-ink focus:outline-none"
              />
              <textarea
                value={headerDescription}
                onChange={(e) => setHeaderDescription(e.target.value)}
                rows={2}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-ink focus:outline-none"
                placeholder="Project description"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleSaveHeader}
                  className="rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
                >
                  Save
                </button>
                <button
                  onClick={() => setEditingHeader(false)}
                  className="rounded-md px-3 py-1.5 text-xs font-medium text-slate-muted hover:bg-gray-100"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="font-display text-2xl font-semibold text-ink">{project.name}</h1>
              {project.description && (
                <p className="mt-1 text-sm text-slate-muted">{project.description}</p>
              )}
            </>
          )}
        </div>

        {isAdmin && !editingHeader && (
          <div className="flex shrink-0 gap-2">
            <button
              onClick={() => setEditingHeader(true)}
              className="rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-slate-muted hover:bg-gray-50"
            >
              Edit
            </button>
            <button
              onClick={handleDeleteProject}
              className="rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-slate-muted hover:border-signal-overdue hover:text-signal-overdue"
            >
              Delete
            </button>
          </div>
        )}
      </div>

      {error && <p className="mt-4 text-sm text-signal-overdue">{error}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_260px]">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                className="rounded-md border border-gray-200 bg-white px-2 py-1.5 text-xs focus:border-ink focus:outline-none"
              >
                <option value="">Everyone</option>
                {project.members.map((m) => (
                  <option key={m.user.id} value={m.user.id}>
                    {m.user.name}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-1.5 text-xs text-slate-muted">
                <input
                  type="checkbox"
                  checked={overdueOnly}
                  onChange={(e) => setOverdueOnly(e.target.checked)}
                  className="rounded border-gray-300"
                />
                Overdue only
              </label>
            </div>

            {isAdmin && (
              <button
                onClick={() => setTaskModal({})}
                className="rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
              >
                New task
              </button>
            )}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {COLUMNS.map((col) => (
              <div key={col.key}>
                <h3 className="mb-2 font-mono text-xs uppercase tracking-wide text-slate-muted">
                  {col.label} · {grouped[col.key].length}
                </h3>
                <div className="space-y-3">
                  {grouped[col.key].map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      canManage={isAdmin}
                      canChangeStatus={isAdmin || task.assigneeId === user.id}
                      onEdit={setTaskModal}
                      onDelete={handleDeleteTask}
                      onStatusChange={handleStatusChange}
                    />
                  ))}
                  {grouped[col.key].length === 0 && (
                    <p className="text-xs text-slate-muted">Nothing here.</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <MembersPanel project={project} isAdmin={isAdmin} currentUserId={user.id} onChanged={loadProject} />
      </div>

      {taskModal !== null && (
        <TaskFormModal
          project={project}
          task={taskModal.id ? taskModal : null}
          onClose={() => setTaskModal(null)}
          onSaved={() => {
            setTaskModal(null);
            loadTasks();
          }}
        />
      )}
    </AppShell>
  );
}
