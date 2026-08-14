import { useState, useEffect, useMemo } from 'react';
import { FolderKanban, ListChecks, Zap, AlertOctagon, Loader2 } from 'lucide-react';
import api from '../api/axios';
import StatCard from '../components/StatCard';
import { VelocityBarChart, PriorityPieChart } from '../components/VelocityChart';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [velocity, setVelocity] = useState([]);
  const [selectedProject, setSelectedProject] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [projectsRes, tasksRes, velocityRes] = await Promise.all([
          api.get('/projects'),
          api.get('/tasks'),
          api.get('/sprints/analytics/velocity')
        ]);
        setProjects(projectsRes.data.data);
        setTasks(tasksRes.data.data);
        setVelocity(velocityRes.data.data);
      } catch (err) {
        console.error('Failed to load dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filteredTasks = useMemo(
    () => (selectedProject === 'all' ? tasks : tasks.filter((t) => t.project?._id === selectedProject)),
    [tasks, selectedProject]
  );

  const myTasks = filteredTasks.filter((t) => t.assignee?._id === user?._id);
  const activeTasks = filteredTasks.filter((t) => t.status !== 'done');
  const doneTasks = filteredTasks.filter((t) => t.status === 'done');
  const blockedTasks = filteredTasks.filter((t) => t.blocker);

  const priorityData = ['low', 'medium', 'high', 'urgent'].map((p) => ({
    name: p.charAt(0).toUpperCase() + p.slice(1),
    value: filteredTasks.filter((t) => t.priority === p).length
  })).filter((d) => d.value > 0);

  const totalVelocityCompletion = velocity.length
    ? Math.round(
        (velocity.reduce((sum, s) => sum + s.completed, 0) / Math.max(1, velocity.reduce((sum, s) => sum + s.committed, 0))) * 100
      )
    : 0;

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
          <h1 className="text-xl font-bold text-slate-800 dark:text-white">Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Team productivity and sprint health at a glance
          </p>
        </div>
        <select
          value={selectedProject}
          onChange={(e) => setSelectedProject(e.target.value)}
          className="input-field sm:w-64"
        >
          <option value="all">All Projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={FolderKanban} label="Active Projects" value={projects.filter((p) => p.status === 'active').length} color="indigo" />
        <StatCard icon={ListChecks} label="Open Issues" value={activeTasks.length} color="amber" />
        <StatCard
          icon={Zap}
          label="Sprint Completion Rate"
          value={`${totalVelocityCompletion}%`}
          trend={totalVelocityCompletion >= 70 ? 5 : -3}
          color="green"
        />
        <StatCard icon={AlertOctagon} label="Blocked Issues" value={blockedTasks.length} color="rose" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h3 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Sprint Velocity</h3>
          {velocity.length > 0 ? (
            <VelocityBarChart data={velocity} />
          ) : (
            <p className="py-10 text-center text-sm text-slate-400">No completed sprints yet.</p>
          )}
        </div>

        <div className="card p-5">
          <h3 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Task Distribution by Priority</h3>
          {priorityData.length > 0 ? (
            <PriorityPieChart data={priorityData} />
          ) : (
            <p className="py-10 text-center text-sm text-slate-400">No tasks to display.</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
            My Assigned Issues ({myTasks.length})
          </h3>
          <div className="space-y-2">
            {myTasks.slice(0, 6).map((t) => (
              <div key={t._id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{t.title}</p>
                  <p className="text-xs text-slate-400">
                    {t.project?.key} · {t.status.replace('-', ' ')}
                  </p>
                </div>
                <span className="badge shrink-0 bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">
                  {t.storyPoints} pts
                </span>
              </div>
            ))}
            {myTasks.length === 0 && <p className="text-sm text-slate-400">No issues currently assigned to you.</p>}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
            Projects Overview
          </h3>
          <div className="space-y-3">
            {projects.map((p) => (
              <div key={p._id}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
                    {p.name}
                  </span>
                  <span className="text-xs text-slate-400">{p.stats?.progress || 0}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-brand-500"
                    style={{ width: `${p.stats?.progress || 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
