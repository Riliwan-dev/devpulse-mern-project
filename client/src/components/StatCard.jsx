const colorMap = {
  indigo: 'bg-brand-50 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400',
  green: 'bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400',
  cyan: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-900/30 dark:text-cyan-400'
};

const StatCard = ({ icon: Icon, label, value, trend, trendLabel, color = 'indigo' }) => {
  const isPositive = typeof trend === 'number' && trend >= 0;

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-bold text-slate-800 dark:text-white">{value}</p>
        </div>
        {Icon && (
          <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${colorMap[color]}`}>
            <Icon size={20} />
          </div>
        )}
      </div>
      {typeof trend === 'number' && (
        <div className="mt-3 flex items-center gap-1 text-xs">
          <span className={isPositive ? 'font-semibold text-green-600' : 'font-semibold text-red-500'}>
            {isPositive ? '+' : ''}
            {trend}%
          </span>
          <span className="text-slate-400">{trendLabel || 'vs last sprint'}</span>
        </div>
      )}
    </div>
  );
};

export default StatCard;
