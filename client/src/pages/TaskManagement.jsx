import { useState, useEffect, useCallback, useMemo } from 'react';
import { Search, Download, Loader2, SlidersHorizontal, X } from 'lucide-react';
import api from '../api/axios';
import KanbanBoard from '../components/KanbanBoard';
import TaskModal from '../components/TaskModal';

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const TAGS = ['bug', 'feature', 'chore', 'refactor'];

const TaskManagement = () => {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [sprints, setSprints] = useState([]);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState([]);
  const [tagFilter, setTagFilter] = useState([]);
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [sortBy, setSortBy] = useState('order');
  const [showFilters, setShowFilters] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTask, setActiveTask] = useState(null);
  const [defaultStatus, setDefaultStatus] = useState('backlog');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const [projectsRes, usersRes] = await Promise.all([api.get('/projects'), api.get('/users')]);
        setProjects(projectsRes.data.data);
        setMembers(usersRes.data.data);
        if (projectsRes.data.data.length > 0) {
          setSelectedProject(projectsRes.data.data[0]._id);
        }
      } catch (err) {
        console.error('Failed to load initial data', err);
      }
    };
    loadInitial();
  }, []);

  const loadTasks = useCallback(async () => {
    if (!selectedProject) return;
    setLoading(true);
    try {
      const params = { project: selectedProject, sortBy, order: 'asc' };
      if (search) params.search = search;
      if (priorityFilter.length) params.priority = priorityFilter.join(',');
      if (tagFilter.length) params.tag = tagFilter.join(',');
      if (assigneeFilter) params.assignee = assigneeFilter;

      const [tasksRes, sprintsRes] = await Promise.all([
        api.get('/tasks', { params }),
        api.get('/sprints', { params: { project: selectedProject } })
      ]);
      setTasks(tasksRes.data.data);
      setSprints(sprintsRes.data.data);
    } catch (err) {
      console.error('Failed to load tasks', err);
    } finally {
      setLoading(false);
    }
  }, [selectedProject, search, priorityFilter, tagFilter, assigneeFilter, sortBy]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const projectMembers = useMemo(() => {
    const project = projects.find((p) => p._id === selectedProject);
    if (!project) return members;
    const memberIds = new Set(project.members?.map((m) => m._id));
    return members.filter((m) => memberIds.has(m._id));
  }, [projects, selectedProject, members]);

  const togglePriority = (p) =>
    setPriorityFilter((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  const toggleTag = (t) => setTagFilter((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));

  const clearFilters = () => {
    setSearch('');
    setPriorityFilter([]);
    setTagFilter([]);
    setAssigneeFilter('');
    setSortBy('order');
  };

  const openCreateModal = (status) => {
    setActiveTask(null);
    setDefaultStatus(status);
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setActiveTask(task);
    setModalOpen(true);
  };

  const handleSaved = (savedTask) => {
    setTasks((prev) => {
      const exists = prev.some((t) => t._id === savedTask._id);
      return exists ? prev.map((t) => (t._id === savedTask._id ? savedTask : t)) : [...prev, savedTask];
    });
  };

  const handleDeleted = (id) => {
    setTasks((prev) => prev.filter((t) => t._id !== id));
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const params = { project: selectedProject };
      if (priorityFilter.length) params.priority = priorityFilter.join(',');
      if (tagFilter.length) params.tag = tagFilter.join(',');

      const response = await api.get('/tasks/export/csv', { params, responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `devpulse-tasks-${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed', err);
    } finally {
      setExporting(false);
    }
  };

  const activeFilterCount = priorityFilter.length + tagFilter.length + (assigneeFilter ? 1 : 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-white">Task Board</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Drag issues across the board as work progresses</p>
        </div>
        <select
          value={selectedProject}
          onChange={(e) => setSelectedProject(e.target.value)}
          className="input-field sm:w-64"
        >
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name} ({p.key})
            </option>
          ))}
        </select>
      </div>

      <div className="card flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search issues by title or description..."
            className="input-field pl-9"
          />
        </div>

        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input-field sm:w-48">
          <option value="order">Sort: Board Order</option>
          <option value="priority">Sort: Priority</option>
          <option value="storyPoints">Sort: Story Points</option>
          <option value="createdAt">Sort: Date Created</option>
          <option value="dueDate">Sort: Due Date</option>
        </select>

        <button onClick={() => setShowFilters((v) => !v)} className="btn-secondary relative">
          <SlidersHorizontal size={15} />
          Filters
          {activeFilterCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-600 text-[10px] text-white">
              {activeFilterCount}
            </span>
          )}
        </button>

        <button onClick={handleExport} disabled={exporting} className="btn-secondary">
          {exporting ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
          Export CSV
        </button>
      </div>

      {showFilters && (
        <div className="card space-y-3 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Filter Issues</p>
            <button onClick={clearFilters} className="flex items-center gap-1 text-xs text-brand-600 hover:underline">
              <X size={12} /> Clear all
            </button>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-slate-500">Priority</p>
            <div className="flex flex-wrap gap-2">
              {PRIORITIES.map((p) => (
                <button
                  key={p}
                  onClick={() => togglePriority(p)}
                  className={`badge cursor-pointer capitalize ${
                    priorityFilter.includes(p)
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-slate-500">Tag</p>
            <div className="flex flex-wrap gap-2">
              {TAGS.map((t) => (
                <button
                  key={t}
                  onClick={() => toggleTag(t)}
                  className={`badge cursor-pointer capitalize ${
                    tagFilter.includes(t)
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-slate-500">Assignee</p>
            <select value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)} className="input-field sm:w-64">
              <option value="">All Assignees</option>
              <option value="unassigned">Unassigned</option>
              {projectMembers.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
        </div>
      ) : (
        <KanbanBoard tasks={tasks} setTasks={setTasks} onCardClick={openEditModal} onAddClick={openCreateModal} />
      )}

      <TaskModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        task={activeTask}
        projectId={selectedProject}
        sprints={sprints}
        members={projectMembers}
        defaultStatus={defaultStatus}
        onSaved={handleSaved}
        onDeleted={handleDeleted}
      />
    </div>
  );
};

export default TaskManagement;
