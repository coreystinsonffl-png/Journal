import { useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { useJournalStore } from '../store/useJournalStore';
import { closedTrades, tradePnl } from '../lib/calculations';
import { formatCurrency, formatCompact, pnlColor } from '../lib/format';
import EmptyState from '../components/EmptyState';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Sizes are in container-query width units (cqw), relative to the 7-column
// grid, so the P&L figure scales with the day cell itself rather than the
// viewport. Each bucket is sized to fill as much of the (square) cell as
// possible without the text overflowing its width — short figures approach
// ~60% of the cell's height, longer ones shrink to keep fitting.
function pnlFontSizeClass(text: string): string {
  const len = text.length;
  if (len <= 3) return 'text-[7cqw]';
  if (len === 4) return 'text-[5.5cqw]';
  if (len === 5) return 'text-[4.5cqw]';
  if (len === 6) return 'text-[3.75cqw]';
  if (len === 7) return 'text-[3.25cqw]';
  return 'text-[2.75cqw]';
}

export default function CalendarPage() {
  const trades = useJournalStore((s) => s.trades);
  const settings = useJournalStore((s) => s.settings);
  const [cursor, setCursor] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const dayMap = useMemo(() => {
    const map = new Map<string, { pnl: number; count: number }>();
    for (const t of closedTrades(trades)) {
      const key = format(new Date(t.exitDate!), 'yyyy-MM-dd');
      const entry = map.get(key) ?? { pnl: 0, count: 0 };
      entry.pnl += tradePnl(t);
      entry.count += 1;
      map.set(key, entry);
    }
    return map;
  }, [trades]);

  const monthStart = startOfMonth(cursor);
  const monthEnd = endOfMonth(cursor);
  const gridStart = startOfWeek(monthStart);
  const gridEnd = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  const maxAbs = useMemo(() => {
    let max = 0;
    for (const [key, v] of dayMap.entries()) {
      if (isSameMonth(new Date(key), cursor)) max = Math.max(max, Math.abs(v.pnl));
    }
    return max || 1;
  }, [dayMap, cursor]);

  const monthTotal = useMemo(() => {
    let total = 0;
    let count = 0;
    for (const [key, v] of dayMap.entries()) {
      if (isSameMonth(new Date(key), cursor)) {
        total += v.pnl;
        count += v.count;
      }
    }
    return { total, count };
  }, [dayMap, cursor]);

  if (trades.length === 0) {
    return <EmptyState />;
  }

  const selectedTrades = selectedDay
    ? closedTrades(trades).filter((t) => format(new Date(t.exitDate!), 'yyyy-MM-dd') === selectedDay)
    : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Calendar</h1>
          <p className="text-sm text-slate-400">Daily P&amp;L across your trading history</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-secondary" onClick={() => setCursor((c) => subMonths(c, 1))}>
            ← Prev
          </button>
          <div className="w-32 text-center text-sm font-semibold">{format(cursor, 'MMMM yyyy')}</div>
          <button className="btn-secondary" onClick={() => setCursor((c) => addMonths(c, 1))}>
            Next →
          </button>
        </div>
      </div>

      <div className="card p-3 md:p-4">
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="text-slate-400">{monthTotal.count} trades this month</span>
          <span className={`font-semibold ${pnlColor(monthTotal.total)}`}>{formatCurrency(monthTotal.total, settings.currency)}</span>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center text-xs text-slate-400">
          {WEEKDAYS.map((d) => (
            <div key={d} className="pb-1 font-medium">
              {d}
            </div>
          ))}
        </div>
        <div className="@container grid grid-cols-7 gap-1.5">
          {days.map((day) => {
            const key = format(day, 'yyyy-MM-dd');
            const data = dayMap.get(key);
            const inMonth = isSameMonth(day, cursor);
            const intensity = data ? Math.min(1, Math.abs(data.pnl) / maxAbs) : 0;
            const isSelected = selectedDay === key;
            const isToday = isSameDay(day, new Date());

            let bg = 'transparent';
            if (data) {
              const alpha = 0.15 + intensity * 0.6;
              bg = data.pnl >= 0 ? `rgba(16, 185, 129, ${alpha})` : `rgba(244, 63, 94, ${alpha})`;
            }

            const pnlText = data ? formatCompact(data.pnl, settings.currency) : null;

            return (
              <button
                key={key}
                onClick={() => data && setSelectedDay(isSelected ? null : key)}
                className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-lg p-1 transition ${
                  inMonth ? '' : 'opacity-30'
                } ${isSelected ? 'ring-2 ring-indigo-500' : ''} ${isToday ? 'border border-indigo-400' : 'border border-transparent'}`}
                style={{ backgroundColor: bg }}
              >
                <span className="absolute left-1.5 top-1 text-[9px] text-slate-500 dark:text-slate-400">{format(day, 'd')}</span>
                {pnlText && (
                  <span
                    className={`${pnlFontSizeClass(pnlText)} whitespace-nowrap font-extrabold leading-none tracking-tight tabular-nums ${
                      data!.pnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {pnlText}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {selectedDay && (
        <div className="card p-4">
          <h2 className="mb-3 text-sm font-semibold">{format(new Date(selectedDay), 'MMMM d, yyyy')}</h2>
          <div className="flex flex-col gap-2">
            {selectedTrades.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800">
                <span className="font-medium">{t.symbol}</span>
                <span className="capitalize text-slate-400">{t.side}</span>
                <span className={`font-medium ${pnlColor(tradePnl(t))}`}>{formatCurrency(tradePnl(t), settings.currency)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
