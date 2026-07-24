import { NavLink, Outlet } from 'react-router-dom';
import { useEffect } from 'react';
import clsx from 'clsx';
import { useJournalStore } from '../store/useJournalStore';
import {
  IconDashboard,
  IconList,
  IconCalendar,
  IconChart,
  IconSettings,
  IconPlus,
  IconSun,
  IconMoon,
} from './icons';
import { computeStats } from '../lib/calculations';
import { formatCurrency, pnlColor } from '../lib/format';

const NAV = [
  { to: '/', label: 'Dashboard', icon: IconDashboard, end: true },
  { to: '/trades', label: 'Trade Log', icon: IconList, end: false },
  { to: '/calendar', label: 'Calendar', icon: IconCalendar, end: false },
  { to: '/analytics', label: 'Analytics', icon: IconChart, end: false },
  { to: '/settings', label: 'Settings', icon: IconSettings, end: false },
];

export default function Layout() {
  const trades = useJournalStore((s) => s.trades);
  const settings = useJournalStore((s) => s.settings);
  const toggleDarkMode = useJournalStore((s) => s.toggleDarkMode);
  const stats = computeStats(trades);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.darkMode);
  }, [settings.darkMode]);

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-slate-200 bg-white px-4 py-5 dark:border-slate-800 dark:bg-slate-900 md:flex">
        <div className="mb-8 flex items-center gap-2 px-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 font-bold text-white">
            T
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight">TradeJournal</div>
            <div className="text-xs text-slate-400">Trading performance</div>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition',
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                )
              }
            >
              <item.icon width={18} height={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-4 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
          <div className="text-xs text-slate-400">Total P&amp;L</div>
          <div className={clsx('text-lg font-semibold', pnlColor(stats.totalPnl))}>
            {formatCurrency(stats.totalPnl, settings.currency)}
          </div>
          <div className="mt-1 text-xs text-slate-400">{stats.closedCount} closed trades</div>
        </div>

        <button onClick={toggleDarkMode} className="btn-secondary mt-3 w-full">
          {settings.darkMode ? <IconSun width={16} height={16} /> : <IconMoon width={16} height={16} />}
          {settings.darkMode ? 'Light mode' : 'Dark mode'}
        </button>
      </aside>

      <div className="flex min-h-screen w-full flex-col md:pl-60">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80 md:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
              T
            </div>
            <span className="text-sm font-semibold">TradeJournal</span>
          </div>
          <button onClick={toggleDarkMode} className="btn-secondary px-2 py-1.5">
            {settings.darkMode ? <IconSun width={16} height={16} /> : <IconMoon width={16} height={16} />}
          </button>
        </header>

        <main className="flex-1 px-4 pb-24 pt-5 md:px-8 md:pb-8 md:pt-8">
          <Outlet />
        </main>

        <nav className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-slate-200 bg-white py-2 dark:border-slate-800 dark:bg-slate-900 md:hidden">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                clsx(
                  'flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium',
                  isActive ? 'text-indigo-500' : 'text-slate-400',
                )
              }
            >
              <item.icon width={20} height={20} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <NavLink
          to="/trades/new"
          className="fixed bottom-20 right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg hover:bg-indigo-500 md:bottom-8 md:right-8"
        >
          <IconPlus width={24} height={24} />
        </NavLink>
      </div>
    </div>
  );
}
