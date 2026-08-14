import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { useTheme } from '../context/ThemeContext';

const PRIORITY_COLORS = {
  low: '#22c55e',
  medium: '#f59e0b',
  high: '#f97316',
  urgent: '#ef4444'
};

const gridColorFor = (isDark) => (isDark ? '#1e293b' : '#e2e8f0');
const textColorFor = (isDark) => (isDark ? '#94a3b8' : '#64748b');

export const VelocityBarChart = ({ data }) => {
  const { isDark } = useTheme();
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColorFor(isDark)} vertical={false} />
        <XAxis dataKey="sprint" tick={{ fontSize: 12, fill: textColorFor(isDark) }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 12, fill: textColorFor(isDark) }} axisLine={false} tickLine={false} />
        <Tooltip
          contentStyle={{
            backgroundColor: isDark ? '#0f172a' : '#ffffff',
            border: `1px solid ${gridColorFor(isDark)}`,
            borderRadius: 8,
            fontSize: 12
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="committed" name="Committed Points" fill="#c7d2fe" radius={[4, 4, 0, 0]} />
        <Bar dataKey="completed" name="Completed Points" fill="#6366f1" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
};

export const BurndownLineChart = ({ data }) => {
  const { isDark } = useTheme();
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColorFor(isDark)} vertical={false} />
        <XAxis dataKey="day" tick={{ fontSize: 11, fill: textColorFor(isDark) }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 12, fill: textColorFor(isDark) }} axisLine={false} tickLine={false} />
        <Tooltip
          contentStyle={{
            backgroundColor: isDark ? '#0f172a' : '#ffffff',
            border: `1px solid ${gridColorFor(isDark)}`,
            borderRadius: 8,
            fontSize: 12
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="ideal" name="Ideal Burndown" stroke="#94a3b8" strokeDasharray="5 5" dot={false} strokeWidth={2} />
        <Line type="monotone" dataKey="actual" name="Actual Remaining" stroke="#6366f1" dot={{ r: 3 }} strokeWidth={2.5} connectNulls={false} />
      </LineChart>
    </ResponsiveContainer>
  );
};

export const PriorityPieChart = ({ data }) => {
  const { isDark } = useTheme();
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
          {data.map((entry, index) => (
            <Cell key={index} fill={PRIORITY_COLORS[entry.name.toLowerCase()] || '#94a3b8'} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: isDark ? '#0f172a' : '#ffffff',
            border: `1px solid ${gridColorFor(isDark)}`,
            borderRadius: 8,
            fontSize: 12
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
};
