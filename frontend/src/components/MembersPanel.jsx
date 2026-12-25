import { useState } from "react";
import { api } from "../api/client";
import { initials } from "../utils/date";

export default function MembersPanel({ project, isAdmin, currentUserId, onChanged }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post(`/projects/${project.id}/members`, { email });
      setEmail("");
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (userId, role) => {
    try {
      await api.patch(`/projects/${project.id}/members/${userId}`, { role });
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemove = async (userId) => {
    try {
      await api.delete(`/projects/${project.id}/members/${userId}`);
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="rounded-lg bg-white p-5 shadow-card">
      <h2 className="font-display text-sm font-semibold text-ink">Members</h2>

      <div className="mt-3 space-y-2">
        {project.members.map((m) => (
          <div key={m.id} className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink font-mono text-[10px] font-medium text-white">
                {initials(m.user.name)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm text-ink">
                  {m.user.name}
                  {m.user.id === currentUserId && <span className="text-slate-muted"> (you)</span>}
                </p>
              </div>
            </div>

            {isAdmin ? (
              <div className="flex shrink-0 items-center gap-2">
                <select
                  value={m.role}
                  onChange={(e) => handleRoleChange(m.user.id, e.target.value)}
                  disabled={m.user.id === project.ownerId}
                  className="rounded-md border border-gray-200 bg-white px-2 py-1 text-xs focus:border-ink focus:outline-none disabled:opacity-50"
                >
                  <option value="ADMIN">Admin</option>
                  <option value="MEMBER">Member</option>
                </select>
                {m.user.id !== project.ownerId && (
                  <button
                    onClick={() => handleRemove(m.user.id)}
                    className="text-xs font-medium text-slate-muted hover:text-signal-overdue"
                  >
                    Remove
                  </button>
                )}
              </div>
            ) : (
              <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 font-mono text-[11px] uppercase text-slate-muted">
                {m.role}
              </span>
            )}
          </div>
        ))}
      </div>

      {isAdmin && (
        <form onSubmit={handleAdd} className="mt-4 flex gap-2 border-t border-gray-100 pt-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="teammate@company.com"
            className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-ink focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="shrink-0 rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
          >
            Add
          </button>
        </form>
      )}

      {error && <p className="mt-2 text-xs text-signal-overdue">{error}</p>}
      {isAdmin && (
        <p className="mt-2 text-xs text-slate-muted">
          They need to already have a Trackline account with this email.
        </p>
      )}
    </div>
  );
}
