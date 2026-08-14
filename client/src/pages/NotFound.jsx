import { Link } from 'react-router-dom';
import { Activity, ArrowLeft } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-light px-4 text-center dark:bg-surface-dark">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-brand-600 text-white">
        <Activity size={28} />
      </div>
      <h1 className="text-6xl font-bold text-slate-800 dark:text-white">404</h1>
      <p className="mt-2 text-lg font-medium text-slate-600 dark:text-slate-300">Page not found</p>
      <p className="mt-1 max-w-sm text-sm text-slate-400">
        The page you're looking for doesn't exist or may have been moved.
      </p>
      <Link to="/dashboard" className="btn-primary mt-6">
        <ArrowLeft size={16} />
        Back to Dashboard
      </Link>
    </div>
  );
};

export default NotFound;
