import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Loader2, Mail, Lock, User as UserIcon, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AuthPage = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: 'admin@devpulse.io', password: 'Admin123!', role: 'developer' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result =
      mode === 'login' ? await login(form.email, form.password) : await register(form);

    setLoading(false);
    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.message);
    }
  };

  const fillDemo = (role) => {
    if (role === 'admin') {
      setForm((prev) => ({ ...prev, email: 'admin@devpulse.io', password: 'Admin123!' }));
    } else {
      setForm((prev) => ({ ...prev, email: 'developer@devpulse.io', password: 'Dev123!' }));
    }
    setMode('login');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-slate-50 px-4 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-white shadow-lg shadow-brand-500/30">
            <Activity size={26} strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">DevPulse</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Collaborative Developer Workspace &amp; Sprint Planner</p>
        </div>

        <div className="card p-6">
          <div className="mb-5 flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              onClick={() => setMode('login')}
              className={`flex-1 rounded-md py-1.5 text-sm font-medium transition-colors ${
                mode === 'login' ? 'bg-white text-slate-800 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500'
              }`}
            >
              Log In
            </button>
            <button
              onClick={() => setMode('register')}
              className={`flex-1 rounded-md py-1.5 text-sm font-medium transition-colors ${
                mode === 'register' ? 'bg-white text-slate-800 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500'
              }`}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Full Name</label>
                <div className="relative">
                  <UserIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    className="input-field pl-9"
                    placeholder="Jane Doe"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  className="input-field pl-9"
                  placeholder="you@company.com"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  className="input-field pl-9"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Role</label>
                <select value={form.role} onChange={(e) => handleChange('role', e.target.value)} className="input-field">
                  <option value="developer">Developer</option>
                  <option value="admin">Admin / Engineering Manager</option>
                </select>
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading && <Loader2 size={16} className="animate-spin" />}
              {mode === 'login' ? 'Log In' : 'Create Account'}
            </button>
          </form>
        </div>

        <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-white/60 p-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
          <div className="mb-2 flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
            <Info size={13} /> Demo accounts (after running the seeder)
          </div>
          <div className="flex gap-2">
            <button onClick={() => fillDemo('admin')} className="btn-secondary flex-1 !py-1.5 text-xs">
              Use Admin Demo
            </button>
            <button onClick={() => fillDemo('developer')} className="btn-secondary flex-1 !py-1.5 text-xs">
              Use Developer Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
