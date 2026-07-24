import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useJournalStore } from '../store/useJournalStore';
import { tradePnl, tradeRMultiple } from '../lib/calculations';
import { formatCurrency, formatDate, pnlColor } from '../lib/format';
import { IconSearch, IconTrash } from '../components/icons';
import EmptyState from '../components/EmptyState';
import type { Trade } from '../types/trade';

type SortKey = 'date' | 'pnl' | 'symbol';

export default function Trades() {
  const trades = useJournalStore((s) => s.trades);
  const settings = useJournalStore((s) => s.settings);
  const deleteTrades = useJournalStore((s) => s.deleteTrades);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [sideFilter, setSideFilter] = useState<'all' | 'long' | 'short'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    let list = [...trades];
    if (statusFilter !== 'all') list = list.filter((t) => t.status === statusFilter);
    if (sideFilter !== 'all') list = list.filter((t) => t.side === sideFilter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.symbol.toLowerCase().includes(q) ||
          t.strategy.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q)) ||
          t.notes.toLowerCase().includes(q),
      );
    }
    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'date') {
        cmp = new Date(a.entryDate).getTime() - new Date(b.entryDate).getTime();
      } else if (sortKey === 'pnl') {
        cmp = tradePnl(a) - tradePnl(b);
      } else if (sortKey === 'symbol') {
        cmp = a.symbol.localeCompare(b.symbol);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [trades, search, statusFilter, sideFilter, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((t) => t.id)));
    }
  }

  function handleBulkDelete() {
    if (selected.size === 0) return;
    if (confirm(`Delete ${selected.size} trade(s)? This cannot be undone.`)) {
      deleteTrades(Array.from(selected));
      setSelected(new Set());
    }
  }

  if (trades.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Trade Log</h1>
          <p className="text-sm text-slate-400">{filtered.length} of {trades.length} trades</p>
        </div>
        <Link to="/trades/new" className="btn-primary">
          + Log a trade
        </Link>
      </div>

      <div className="card flex flex-wrap items-center gap-3 p-3">
        <div className="relative min-w-[200px] flex-1">
          <IconSearch width={16} height={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Search symbol, strategy, tag, notes…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="input w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}>
          <option value="all">All status</option>
          <option value="open">Open</option>
          <option value="closed">Closed</option>
        </select>
        <select className="input w-auto" value={sideFilter} onChange={(e) => setSideFilter(e.target.value as typeof sideFilter)}>
          <option value="all">All sides</option>
          <option value="long">Long</option>
          <option value="short">Short</option>
        </select>
        {selected.size > 0 && (
          <button onClick={handleBulkDelete} className="btn-danger">
            <IconTrash width={16} height={16} />
            Delete {selected.size}
          </button>
        )}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left text-xs text-slate-400 dark:border-slate-800">
              <th className="w-10 py-3 pl-4">
                <input
                  type="checkbox"
                  checked={selected.size > 0 && selected.size === filtered.length}
                  onChange={toggleSelectAll}
                  className="accent-indigo-600"
                />
              </th>
              <SortHeader label="Symbol" active={sortKey === 'symbol'} dir={sortDir} onClick={() => toggleSort('symbol')} />
              <th className="py-3 font-medium">Side</th>
              <th className="py-3 font-medium">Strategy</th>
              <SortHeader label="Entry Date" active={sortKey === 'date'} dir={sortDir} onClick={() => toggleSort('date')} />
              <th className="py-3 font-medium">Status</th>
              <th className="py-3 font-medium">R</th>
              <SortHeader label="P&L" align="right" active={sortKey === 'pnl'} dir={sortDir} onClick={() => toggleSort('pnl')} />
            </tr>
          </thead>
          <tbody>
            {filtered.map((t) => (
              <TradeRow key={t.id} trade={t} selected={selected.has(t.id)} onToggle={() => toggleSelect(t.id)} currency={settings.currency} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SortHeader({
  label,
  active,
  dir,
  onClick,
  align,
}: {
  label: string;
  active: boolean;
  dir: 'asc' | 'desc';
  onClick: () => void;
  align?: 'left' | 'right';
}) {
  return (
    <th className={`py-3 font-medium ${align === 'right' ? 'pr-4 text-right' : ''}`}>
      <button onClick={onClick} className={`inline-flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-200 ${active ? 'text-slate-700 dark:text-slate-200' : ''}`}>
        {label}
        {active && <span className="text-[10px]">{dir === 'asc' ? '▲' : '▼'}</span>}
      </button>
    </th>
  );
}

function TradeRow({
  trade,
  selected,
  onToggle,
  currency,
}: {
  trade: Trade;
  selected: boolean;
  onToggle: () => void;
  currency: string;
}) {
  const pnl = tradePnl(trade);
  const r = tradeRMultiple(trade);
  return (
    <tr className="border-b border-slate-50 last:border-0 hover:bg-slate-50 dark:border-slate-900 dark:hover:bg-slate-800/50">
      <td className="py-3 pl-4">
        <input type="checkbox" checked={selected} onChange={onToggle} className="accent-indigo-600" />
      </td>
      <td className="py-3">
        <Link to={`/trades/${trade.id}`} className="font-medium hover:text-indigo-500">
          {trade.symbol}
        </Link>
        <div className="text-xs text-slate-400">{trade.assetClass}</div>
      </td>
      <td className="py-3 capitalize text-slate-500">{trade.side}</td>
      <td className="py-3 text-slate-500">{trade.strategy || '—'}</td>
      <td className="py-3 text-slate-500">{formatDate(trade.entryDate)}</td>
      <td className="py-3">
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
            trade.status === 'open'
              ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
          }`}
        >
          {trade.status}
        </span>
      </td>
      <td className={`py-3 tabular-nums ${r != null ? pnlColor(r) : 'text-slate-400'}`}>{r != null ? `${r.toFixed(2)}R` : '—'}</td>
      <td className={`py-3 pr-4 text-right font-medium tabular-nums ${pnlColor(pnl)}`}>
        {trade.status === 'closed' ? formatCurrency(pnl, currency) : '—'}
      </td>
    </tr>
  );
}
