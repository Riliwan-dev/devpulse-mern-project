import { useState, useEffect, useCallback } from 'react';
import { Plus, Loader2, Calendar, Target, Trash2, X } from 'lucide-react';
import api from '../api/axios';
import { BurndownLineChart } from '../components/VelocityChart';
import { useAuth } from '../context/AuthContext';

const STATUS_BADGE = {
  planned: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  active: 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  completed: 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300'
};

const emptySprintForm = { name: '', project: '', goal: '', startDate: '', endDate: '' };

const SprintPlanner = () => {
  const { isAdmin } = useAuth();
  const [projects, setProjects] = useState([]);
  const [sprints, setSprints] = useState([]);
  const [selectedSprint, setSelectedSprint] = useState(null);
  const [burndown, setBurndown] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptySprintForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [retro, setRetro] = useState({ wentWell: '', toImprove: '', actionItems: '' });
  const [savingRetro, setSavingRetro] = useState(false);

  const loadSprints = useCallback(async () => {
    setLoading(true);
    try {
      const [projectsRes, sprintsRes] = await Promise.all([api.get('/projects'), api.get('/sprints')]);
      setProjects(projectsRes.data.data);
      setSprints(sprintsRes.data.data);
      if (sprintsRes.data.data.length > 0 && !selectedSprint) {
        const active = sprintsRes.data.data.find((s) => s.status === 'active') || sprintsRes.data.data[0];
        setSelectedSprint(active);
      }
    } catch (err) {
      console.error('Failed to load sprints', err);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadSprints();
  }, [loadSprints]);

  useEffect(() => {
    const loadBurndown = async () => {
      if (!selectedSprint) return;
      try {
        const { data } = await api.get(`/sprints/${selectedSprint._id}/burndown`);
        setBurndown(data.data);
        setRetro(selectedSprint.retrospective || { wentWell: '', toImprove: '', actionItems: '' });
      } catch (err) {
        console.error('Failed to load burndown', err);
      }
    };
    loadBurndown();
  }, [selectedSprint]);

  const handleCreateSprint = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { data } = await api.post('/sprints', form);
      setSprints((prev) => [data.data, ...prev]);
      setShowModal(false);
      setForm(emptySprintForm);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create sprint.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSprint = async (id) => {
    if (!window.confirm('Delete this sprint? Its tasks will return to the backlog.')) return;
    try {
      await api.delete(`/sprints/${id}`);
      setSprints((prev) => prev.filter((s) => s._id !== id));
      if (selectedSprint?._id === id) setSelectedSprint(null);
    } catch (err) {
      console.error('Failed to delete sprint', err);
    }
  };

  const handleSaveRetro = async () => {
    if (!selectedSprint) return;
    setSavingRetro(true);
    try {
      const { data } = await api.put(`/sprints/${selectedSprint._id}`, { retrospective: retro });
      setSelectedSprint(data.data);
      setSprints((prev) => prev.map((s) => (s._id === data.data._id ? data.data : s)));
    } catch (err) {
      console.error('Failed to save retrospective', err);
    } finally {
      setSavingRetro(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-white">Sprint Planner</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Plan cycles, track burndown, and capture retrospectives</p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowModal(true)} className="btn-primary">
            <Plus size={16} /> New Sprint
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        <div className="card p-4 lg:col-span-1">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">All Sprints</h3>
          <div className="max-h-[520px] space-y-2 overflow-y-auto">
            {sprints.map((s) => (
              <div
                key={s._id}
                onClick={() => setSelectedSprint(s)}
                className={`cursor-pointer rounded-lg border p-3 transition-colors ${
                  selectedSprint?._id === s._id
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
                    : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{s.name}</span>
                  {isAdmin && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteSprint(s._id);
                      }}
                      className="text-slate-300 hover:text-red-500"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
                <p className="mb-1.5 truncate text-xs text-slate-400">{s.project?.name}</p>
                <span className={`badge ${STATUS_BADGE[s.status]}`}>{s.status}</span>
              </div>
            ))}
            {sprints.length === 0 && <p className="text-sm text-slate-400">No sprints yet. Create one to get started.</p>}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-3">
          {selectedSprint ? (
            <>
              <div className="card p-5">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800 dark:text-white">{selectedSprint.name}</h2>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                      <Calendar size={12} />
                      {new Date(selectedSprint.startDate).toLocaleDateString()} — {new Date(selectedSprint.endDate).toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`badge ${STATUS_BADGE[selectedSprint.status]}`}>{selectedSprint.status}</span>
                </div>

                {selectedSprint.goal && (
                  <div className="mb-4 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                    <Target size={15} className="mt-0.5 shrink-0 text-brand-500" />
                    {selectedSprint.goal}
                  </div>
                )}

                <div className="mb-4 grid grid-cols-3 gap-3">
                  <div className="rounded-lg bg-slate-50 p-3 text-center dark:bg-slate-800/60">
                    <p className="text-lg font-bold text-slate-800 dark:text-white">{selectedSprint.committedPoints}</p>
                    <p className="text-xs text-slate-400">Committed Pts</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 text-center dark:bg-slate-800/60">
                    <p className="text-lg font-bold text-green-600">{selectedSprint.completedPoints}</p>
                    <p className="text-xs text-slate-400">Completed Pts</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 text-center dark:bg-slate-800/60">
                    <p className="text-lg font-bold text-brand-600">
                      {selectedSprint.committedPoints
                        ? Math.round((selectedSprint.completedPoints / selectedSprint.committedPoints) * 100)
                        : 0}
                      %
                    </p>
                    <p className="text-xs text-slate-400">Progress</p>
                  </div>
                </div>

                <h3 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Burndown Chart</h3>
                {burndown ? (
                  <BurndownLineChart data={burndown.burndown} />
                ) : (
                  <Loader2 className="mx-auto my-10 h-6 w-6 animate-spin text-brand-500" />
                )}
              </div>

              <div className="card p-5">
                <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Sprint Retrospective</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">What went well</label>
                    <textarea
                      disabled={!isAdmin}
                      value={retro.wentWell}
                      onChange={(e) => setRetro((prev) => ({ ...prev, wentWell: e.target.value }))}
                      rows={3}
                      className="input-field resize-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">What to improve</label>
                    <textarea
                      disabled={!isAdmin}
                      value={retro.toImprove}
                      onChange={(e) => setRetro((prev) => ({ ...prev, toImprove: e.target.value }))}
                      rows={3}
                      className="input-field resize-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Action items</label>
                    <textarea
                      disabled={!isAdmin}
                      value={retro.actionItems}
                      onChange={(e) => setRetro((prev) => ({ ...prev, actionItems: e.target.value }))}
                      rows={3}
                      className="input-field resize-none"
                    />
                  </div>
                </div>
                {isAdmin && (
                  <div className="mt-3 flex justify-end">
                    <button onClick={handleSaveRetro} disabled={savingRetro} className="btn-primary">
                      {savingRetro && <Loader2 size={14} className="animate-spin" />}
                      Save Retrospective
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="card flex h-64 items-center justify-center text-sm text-slate-400">
              Select a sprint to view details
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-800 dark:text-white">Create New Sprint</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            {error && (
              <div className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                {error}
              </div>
            )}
            <form onSubmit={handleCreateSprint} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Sprint Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className="input-field"
                  placeholder="Sprint 15"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Project</label>
                <select
                  required
                  value={form.project}
                  onChange={(e) => setForm((p) => ({ ...p, project: e.target.value }))}
                  className="input-field"
                >
                  <option value="">Select a project</option>
                  {projects.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Sprint Goal</label>
                <textarea
                  value={form.goal}
                  onChange={(e) => setForm((p) => ({ ...p, goal: e.target.value }))}
                  rows={2}
                  className="input-field resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">Start Date</label>
                  <input
                    required
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">End Date</label>
                  <input
                    required
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                    className="input-field"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  Create Sprint
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SprintPlanner;
