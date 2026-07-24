import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useJournalStore } from '../store/useJournalStore';
import { closedTrades, groupBy, tradePnl } from '../lib/calculations';
import { formatCurrency, formatCompact, formatPct } from '../lib/format';
import EmptyState from '../components/EmptyState';

const DOW_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function Analytics() {
  const trades = useJournalStore((s) => s.trades);
  const settings = useJournalStore((s) => s.settings);

  const bySymbol = useMemo(() => groupBy(trades, (t) => t.symbol), [trades]);
  const byStrategy = useMemo(() => groupBy(trades, (t) => t.strategy), [trades]);
  const byEmotion = useMemo(() => groupBy(trades, (t) => t.emotion || 'unspecified'), [trades]);
  const byDow = useMemo(
    () => groupBy(trades, (t) => new Date(t.exitDate ?? t.entryDate).toLocaleDateString('en-US', { weekday: 'long' })),
    [trades],
  );
  const byTag = useMemo(() => {
    const out: Record<string, { pnl: number; count: number; wins: number }> = {};
    for (const t of closedTrades(trades)) {
      const pnl = tradePnl(t);
      const tags = t.tags.length ? t.tags : ['untagged'];
      for (const tag of tags) {
        if (!out[tag]) out[tag] = { pnl: 0, count: 0, wins: 0 };
        out[tag].pnl += pnl;
        out[tag].count += 1;
        if (pnl > 0) out[tag].wins += 1;
      }
    }
    return out;
  }, [trades]);

  if (trades.length === 0) {
    return <EmptyState />;
  }

  const symbolData = toChartData(bySymbol).slice(0, 10);
  const strategyData = toChartData(byStrategy);
  const emotionData = toChartData(byEmotion);
  const tagData = toChartData(byTag).slice(0, 10);
  const dowData = DOW_ORDER.map((d) => ({
    name: d.slice(0, 3),
    pnl: byDow[d]?.pnl ?? 0,
    count: byDow[d]?.count ?? 0,
    winRate: byDow[d] ? (byDow[d].wins / byDow[d].count) * 100 : 0,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Analytics</h1>
        <p className="text-sm text-slate-400">Break down performance by symbol, strategy, and behavior</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="P&L by Symbol" data={symbolData} currency={settings.currency} />
        <ChartCard title="P&L by Strategy" data={strategyData} currency={settings.currency} />
        <ChartCard title="P&L by Day of Week" data={dowData} currency={settings.currency} />
        <ChartCard title="P&L by Tag" data={tagData} currency={settings.currency} />
      </div>

      <div className="card p-4 md:p-6">
        <h2 className="mb-4 text-sm font-semibold">Win Rate by Emotion / Mindset</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {emotionData.map((e) => (
            <div key={e.name} className="rounded-lg border border-slate-100 p-3 dark:border-slate-800">
              <div className="text-xs capitalize text-slate-400">{e.name}</div>
              <div className="text-lg font-semibold">{formatPct(e.winRate)}</div>
              <div className="text-xs text-slate-400">
                {e.count} trades · {formatCurrency(e.pnl, settings.currency)}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card overflow-x-auto p-4 md:p-6">
        <h2 className="mb-4 text-sm font-semibold">Strategy Performance Table</h2>
        <table className="w-full min-w-[500px] text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left text-xs text-slate-400 dark:border-slate-800">
              <th className="pb-2 font-medium">Strategy</th>
              <th className="pb-2 text-right font-medium">Trades</th>
              <th className="pb-2 text-right font-medium">Win Rate</th>
              <th className="pb-2 text-right font-medium">Total P&amp;L</th>
              <th className="pb-2 text-right font-medium">Avg P&amp;L</th>
            </tr>
          </thead>
          <tbody>
            {strategyData
              .sort((a, b) => b.pnl - a.pnl)
              .map((s) => (
                <tr key={s.name} className="border-b border-slate-50 last:border-0 dark:border-slate-900">
                  <td className="py-2 font-medium">{s.name}</td>
                  <td className="py-2 text-right text-slate-500">{s.count}</td>
                  <td className="py-2 text-right text-slate-500">{formatPct(s.winRate)}</td>
                  <td className={`py-2 text-right font-medium ${s.pnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {formatCurrency(s.pnl, settings.currency)}
                  </td>
                  <td className="py-2 text-right text-slate-500">{formatCurrency(s.pnl / s.count, settings.currency)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function toChartData(map: Record<string, { pnl: number; count: number; wins: number }>) {
  return Object.entries(map)
    .map(([name, v]) => ({ name, pnl: v.pnl, count: v.count, winRate: v.count ? (v.wins / v.count) * 100 : 0 }))
    .sort((a, b) => b.pnl - a.pnl);
}

function ChartCard({
  title,
  data,
  currency,
}: {
  title: string;
  data: { name: string; pnl: number; count: number; winRate: number }[];
  currency: string;
}) {
  return (
    <div className="card p-4 md:p-6">
      <h2 className="mb-4 text-sm font-semibold">{title}</h2>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} className="text-slate-200 dark:text-slate-800" stroke="currentColor" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="currentColor" className="text-slate-400" />
          <YAxis tick={{ fontSize: 11 }} width={56} tickFormatter={(v) => formatCompact(v, currency)} stroke="currentColor" className="text-slate-400" />
          <Tooltip
            contentStyle={{ background: '#0f172a', border: 'none', borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: '#94a3b8' }}
            formatter={(value, name) => [name === 'pnl' ? formatCurrency(Number(value), currency) : String(value), name === 'pnl' ? 'P&L' : String(name)]}
          />
          <Bar dataKey="pnl" radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.pnl >= 0 ? '#10b981' : '#f43f5e'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
