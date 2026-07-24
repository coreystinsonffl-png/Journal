import type { ReactNode } from 'react';
import clsx from 'clsx';

interface StatCardProps {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  valueClassName?: string;
  icon?: ReactNode;
}

export default function StatCard({ label, value, sub, valueClassName, icon }: StatCardProps) {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</span>
        {icon && <span className="text-slate-300 dark:text-slate-600">{icon}</span>}
      </div>
      <div className={clsx('mt-2 text-2xl font-semibold tabular-nums', valueClassName)}>{value}</div>
      {sub && <div className="mt-1 text-xs text-slate-400">{sub}</div>}
    </div>
  );
}
