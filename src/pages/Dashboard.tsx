import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useJournalStore } from '../store/useJournalStore';
import { computeEquityCurve, computeStats, tradePnl } from '../lib/calculations';
import { formatCurrency, formatDate, formatPct, pnlColor } from '../lib/format';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';

export default function Dashboard() {
  const trades = useJournalStore((s) => s.trades);
  const settings = useJournalStore((s) => s.settings);
  const stats = computeStats(trades);
  const equity = computeEquityCurve(trades, settings.startingBalance);
  const recent = [...trades]
    .filter((t) => t.status === 'closed')
    .sort((a, b) => new Date(b.exitDate ?? b.entryDate).getTime() - new Date(a.exitDate ?? a.entryDate).getTime())
    .slice(0, 6);

  if (trades.length === 0) {
    return <EmptyState />;
  }

  const currentBalance = settings.startingBalance + stats.totalPnl;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Dashboard</h1>
          <p className="text-sm text-slate-400">Performance overview across all trades</p>
        </div>
        <Link to="/trades/new" className="btn-primary">
          + Log a trade
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <StatCard
          label="Account Balance"
          value={formatCurrency(currentBalance, settings.currency)}
          sub={`Start: ${formatCurrency(settings.startingBalance, settings.currency)}`}
        />
        <StatCard
          label="Total P&L"
          value={formatCurrency(stats.totalPnl, settings.currency)}
          valueClassName={pnlColor(stats.totalPnl)}
          sub={`${stats.closedCount} closed trades`}
        />
        <StatCard
          label="Win Rate"
          value={formatPct(stats.winRate)}
          sub={`${stats.wins}W / ${stats.losses}L / ${stats.breakeven}BE`}
        />
        <StatCard
          label="Profit Factor"
          value={stats.profitFactor == null ? '∞' : stats.profitFactor.toFixed(2)}
          sub="Gross profit / gross loss"
        />
        <StatCard
          label="Avg Win / Loss"
          value={
            <span>
              <span className="text-emerald-500">{formatCurrency(stats.avgWin, settings.currency)}</span>
              {' / '}
              <span className="text-rose-500">{formatCurrency(stats.avgLoss, settings.currency)}</span>
            </span>
          }
          sub="Per closed trade"
        />
        <StatCard
          label="Expectancy"
          value={formatCurrency(stats.expectancy, settings.currency)}
          valueClassName={pnlColor(stats.expectancy)}
          sub={stats.avgR != null ? `Avg R: ${stats.avgR.toFixed(2)}` : 'Set stop-loss for R stats'}
        />
      </div>

      <div className="card p-4 md:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Equity Curve</h2>
          <span className="text-xs text-slate-400">{equity.length - 1} trades plotted</span>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={equity} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
            <defs>
              <linearGradient id="equityFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-slate-200 dark:text-slate-800" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} interval="preserveStartEnd" minTickGap={30} stroke="currentColor" className="text-slate-400" />
            <YAxis
              tick={{ fontSize: 11 }}
              width={64}
              tickFormatter={(v) => formatCurrency(v, settings.currency)}
              stroke="currentColor"
              className="text-slate-400"
              domain={['auto', 'auto']}
            />
            <Tooltip
              contentStyle={{ background: 'var(--tw-color-slate-900, #0f172a)', border: 'none', borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: '#94a3b8' }}
              formatter={(value) => [formatCurrency(Number(value), settings.currency), 'Balance']}
            />
            <Area type="monotone" dataKey="balance" stroke="#6366f1" strokeWidth={2} fill="url(#equityFill)" isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Recent Trades</h2>
            <Link to="/trades" className="text-xs font-medium text-indigo-500 hover:underline">
              View all →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs text-slate-400 dark:border-slate-800">
                  <th className="pb-2 font-medium">Symbol</th>
                  <th className="pb-2 font-medium">Side</th>
                  <th className="pb-2 font-medium">Exit Date</th>
                  <th className="pb-2 text-right font-medium">P&amp;L</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((t) => (
                  <tr
                    key={t.id}
                    className="border-b border-slate-50 last:border-0 hover:bg-slate-50 dark:border-slate-900 dark:hover:bg-slate-800/50"
                  >
                    <td className="py-2">
                      <Link to={`/trades/${t.id}`} className="font-medium hover:text-indigo-500">
                        {t.symbol}
                      </Link>
                    </td>
                    <td className="py-2 capitalize text-slate-500">{t.side}</td>
                    <td className="py-2 text-slate-500">{formatDate(t.exitDate)}</td>
                    <td className={`py-2 text-right font-medium tabular-nums ${pnlColor(tradePnl(t))}`}>
                      {formatCurrency(tradePnl(t), settings.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-4">
          <h2 className="mb-3 text-sm font-semibold">Streaks &amp; Extremes</h2>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Current streak</span>
              <span className={stats.currentStreak.type === 'win' ? 'text-emerald-500' : stats.currentStreak.type === 'loss' ? 'text-rose-500' : ''}>
                {stats.currentStreak.count} {stats.currentStreak.type}
                {stats.currentStreak.count !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Best win streak</span>
              <span className="text-emerald-500">{stats.bestStreak}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Worst loss streak</span>
              <span className="text-rose-500">{stats.worstStreak}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Largest win</span>
              <span className="text-emerald-500">{formatCurrency(stats.largestWin, settings.currency)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Largest loss</span>
              <span className="text-rose-500">{formatCurrency(stats.largestLoss, settings.currency)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Open positions</span>
              <span>{stats.openCount}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
