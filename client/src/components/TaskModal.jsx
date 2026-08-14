import { useState, useEffect } from 'react';
import { X, Trash2, Send, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const STATUS_OPTIONS = [
  { value: 'backlog', label: 'Backlog' },
  { value: 'todo', label: 'To Do' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'code-review', label: 'Code Review' },
  { value: 'done', label: 'Done' }
];
const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'];
const TAG_OPTIONS = ['bug', 'feature', 'chore', 'refactor'];
const POINT_OPTIONS = [1, 2, 3, 5, 8, 13, 21];

const emptyTask = {
  title: '',
  description: '',
  status: 'backlog',
  priority: 'medium',
  tag: 'feature',
  storyPoints: 1,
  assignee: '',
  sprint: '',
  loggedHours: 0,
  blocker: '',
  dueDate: ''
};

const TaskModal = ({ isOpen, onClose, task, projectId, sprints, members, defaultStatus, onSaved, onDeleted }) => {
  const { user, isAdmin } = useAuth();
  const [form, setForm] = useState(emptyTask);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [comments, setComments] = useState([]);

  const isEditing = Boolean(task?._id);
  const isOwner = task && (task.assignee?._id === user?._id || task.reporter?._id === user?._id);
  const canEditCore = isAdmin || !isEditing || isOwner;

  useEffect(() => {
    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        status: task.status || 'backlog',
        priority: task.priority || 'medium',
        tag: task.tag || 'feature',
        storyPoints: task.storyPoints || 1,
        assignee: task.assignee?._id || '',
        sprint: task.sprint?._id || '',
        loggedHours: task.loggedHours || 0,
        blocker: task.blocker || '',
        dueDate: task.dueDate ? task.dueDate.split('T')[0] : ''
      });
      setComments(task.comments || []);
    } else {
      setForm({ ...emptyTask, status: defaultStatus || 'backlog' });
      setComments([]);
    }
    setError('');
    setCommentText('');
  }, [task, isOpen, defaultStatus]);

  if (!isOpen) return null;

  const handleChange = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Title is required.');
      return;
    }
    setSaving(true);
    setError('');

    try {
      const payload = {
        title: form.title,
        description: form.description,
        status: form.status,
        priority: form.priority,
        tag: form.tag,
        loggedHours: Number(form.loggedHours) || 0,
        blocker: form.blocker,
        dueDate: form.dueDate || null
      };

      if (isAdmin) {
        payload.storyPoints = Number(form.storyPoints);
        payload.assignee = form.assignee || null;
        payload.sprint = form.sprint || null;
      }

      if (isEditing) {
        const { data } = await api.put(`/tasks/${task._id}`, payload);
        onSaved(data.data);
      } else {
        const { data } = await api.post('/tasks', {
          ...payload,
          project: projectId,
          storyPoints: form.storyPoints,
          assignee: form.assignee || null,
          sprint: form.sprint || null
        });
        onSaved(data.data);
      }
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save task.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this task permanently? This cannot be undone.')) return;
    try {
      await api.delete(`/tasks/${task._id}`);
      onDeleted(task._id);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete task.');
    }
  };

  const handleAddComment = async () => {
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      const { data } = await api.post(`/tasks/${task._id}/comments`, { text: commentText });
      setComments(data.data);
      setCommentText('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add comment.');
    } finally {
      setPostingComment(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl dark:bg-slate-900">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-800 dark:text-white">
            {isEditing ? 'Edit Issue' : 'Create New Issue'}
          </h2>
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Title</label>
            <input
              type="text"
              disabled={!canEditCore}
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              className="input-field"
              placeholder="e.g. Fix null pointer in checkout flow"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Description</label>
            <textarea
              disabled={!canEditCore}
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
              rows={3}
              className="input-field resize-none"
              placeholder="Describe the issue, acceptance criteria, or context..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Status</label>
              <select value={form.status} onChange={(e) => handleChange('status', e.target.value)} className="input-field">
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Priority</label>
              <select
                disabled={!canEditCore}
                value={form.priority}
                onChange={(e) => handleChange('priority', e.target.value)}
                className="input-field capitalize"
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p} value={p} className="capitalize">
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Tag</label>
              <select
                disabled={!canEditCore}
                value={form.tag}
                onChange={(e) => handleChange('tag', e.target.value)}
                className="input-field capitalize"
              >
                {TAG_OPTIONS.map((t) => (
                  <option key={t} value={t} className="capitalize">
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Story Points {!isAdmin && <span className="text-slate-400">(Admin only)</span>}
              </label>
              <select
                disabled={!isAdmin}
                value={form.storyPoints}
                onChange={(e) => handleChange('storyPoints', e.target.value)}
                className="input-field"
              >
                {POINT_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Assignee {!isAdmin && <span className="text-slate-400">(Admin only)</span>}
              </label>
              <select
                disabled={!isAdmin}
                value={form.assignee}
                onChange={(e) => handleChange('assignee', e.target.value)}
                className="input-field"
              >
                <option value="">Unassigned</option>
                {members?.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Sprint {!isAdmin && <span className="text-slate-400">(Admin only)</span>}
              </label>
              <select
                disabled={!isAdmin}
                value={form.sprint}
                onChange={(e) => handleChange('sprint', e.target.value)}
                className="input-field"
              >
                <option value="">Backlog (no sprint)</option>
                {sprints?.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Logged Hours</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={form.loggedHours}
                onChange={(e) => handleChange('loggedHours', e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Due Date</label>
              <input
                type="date"
                disabled={!canEditCore}
                value={form.dueDate}
                onChange={(e) => handleChange('dueDate', e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Blocker (optional)</label>
            <input
              type="text"
              value={form.blocker}
              onChange={(e) => handleChange('blocker', e.target.value)}
              className="input-field"
              placeholder="What's blocking progress on this issue?"
            />
          </div>

          {isEditing && (
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <p className="mb-2 text-xs font-medium text-slate-500">Comments ({comments.length})</p>
              <div className="mb-2 max-h-40 space-y-2 overflow-y-auto">
                {comments.map((c, idx) => (
                  <div key={c._id || idx} className="rounded-md bg-slate-50 px-2.5 py-1.5 text-xs dark:bg-slate-800">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {c.author?.name || 'Team member'}:
                    </span>{' '}
                    <span className="text-slate-600 dark:text-slate-300">{c.text}</span>
                  </div>
                ))}
                {comments.length === 0 && <p className="text-xs text-slate-400">No comments yet.</p>}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a comment..."
                  className="input-field"
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddComment())}
                />
                <button
                  type="button"
                  onClick={handleAddComment}
                  disabled={postingComment}
                  className="btn-secondary px-3"
                >
                  {postingComment ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
            {isEditing && isAdmin ? (
              <button type="button" onClick={handleDelete} className="btn-danger">
                <Trash2 size={15} />
                Delete
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving && <Loader2 size={15} className="animate-spin" />}
                {isEditing ? 'Save Changes' : 'Create Issue'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaskModal;
