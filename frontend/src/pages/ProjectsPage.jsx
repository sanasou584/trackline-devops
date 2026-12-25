import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppShell from "../components/AppShell";
import ProjectFormModal from "../components/ProjectFormModal";
import { api } from "../api/client";

function RoleTag({ role }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 font-mono text-[11px] uppercase tracking-wide ${
        role === "ADMIN" ? "bg-ink text-white" : "bg-gray-100 text-slate-muted"
      }`}
    >
      {role}
    </span>
  );
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);

  const load = () => {
    api
      .get("/projects")
      .then((data) => setProjects(data.projects))
      .catch((err) => setError(err.message));
  };

  useEffect(load, []);

  return (
    <AppShell>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Projects</h1>
          <p className="mt-1 text-sm text-slate-muted">Every project you're a part of.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          New project
        </button>
      </div>

      {error && <p className="mt-6 text-sm text-signal-overdue">{error}</p>}

      {projects && projects.length === 0 && (
        <div className="mt-8 rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-muted">No projects yet. Create your first one to get moving.</p>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {projects?.map((p) => (
          <Link
            key={p.id}
            to={`/projects/${p.id}`}
            className="block rounded-lg bg-white p-5 shadow-card transition-shadow hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-ink">{p.name}</h3>
              <RoleTag role={p.myRole} />
            </div>
            {p.description && (
              <p className="mt-1 line-clamp-2 text-sm text-slate-muted">{p.description}</p>
            )}
            <div className="mt-4 flex gap-4 font-mono text-xs text-slate-muted">
              <span>{p.memberCount} member{p.memberCount === 1 ? "" : "s"}</span>
              <span>{p.taskCount} task{p.taskCount === 1 ? "" : "s"}</span>
            </div>
          </Link>
        ))}
      </div>

      {showModal && (
        <ProjectFormModal
          onClose={() => setShowModal(false)}
          onCreated={() => {
            setShowModal(false);
            load();
          }}
        />
      )}
    </AppShell>
  );
}
