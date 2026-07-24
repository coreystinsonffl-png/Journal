import { Link, useNavigate, useParams } from 'react-router-dom';
import { useJournalStore } from '../store/useJournalStore';
import { tradePnl, tradeRMultiple, tradeReturnPct } from '../lib/calculations';
import { formatCurrency, formatDateTime, pnlColor } from '../lib/format';
import { IconEdit, IconTrash } from '../components/icons';

export default function TradeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const trades = useJournalStore((s) => s.trades);
  const deleteTrade = useJournalStore((s) => s.deleteTrade);
  const settings = useJournalStore((s) => s.settings);

  const trade = trades.find((t) => t.id === id);

  if (!trade) {
    return (
      <div className="text-center text-slate-400">
        Trade not found. <Link to="/trades" className="text-indigo-500">Back to trade log</Link>
      </div>
    );
  }

  const pnl = tradePnl(trade);
  const r = tradeRMultiple(trade);
  const returnPct = tradeReturnPct(trade);

  function handleDelete() {
    if (!trade) return;
    if (confirm(`Delete ${trade.symbol} trade? This cannot be undone.`)) {
      deleteTrade(trade.id);
      navigate('/trades');
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold">{trade.symbol}</h1>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${trade.side === 'long' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400'}`}>
              {trade.side}
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              {trade.status}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            {trade.assetClass} · {trade.account} · {formatDateTime(trade.entryDate)}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to={`/trades/${trade.id}/edit`} className="btn-secondary">
            <IconEdit width={16} height={16} />
            Edit
          </Link>
          <button onClick={handleDelete} className="btn-danger">
            <IconTrash width={16} height={16} />
            Delete
          </button>
        </div>
      </div>

      {trade.status === 'closed' && (
        <div className="mb-6 grid grid-cols-3 gap-3">
          <div className="card p-4 text-center">
            <div className="text-xs text-slate-400">P&amp;L</div>
            <div className={`text-xl font-semibold ${pnlColor(pnl)}`}>{formatCurrency(pnl, settings.currency)}</div>
          </div>
          <div className="card p-4 text-center">
            <div className="text-xs text-slate-400">R-Multiple</div>
            <div className={`text-xl font-semibold ${r != null ? pnlColor(r) : 'text-slate-400'}`}>{r != null ? `${r.toFixed(2)}R` : '—'}</div>
          </div>
          <div className="card p-4 text-center">
            <div className="text-xs text-slate-400">Return</div>
            <div className={`text-xl font-semibold ${returnPct != null ? pnlColor(returnPct) : 'text-slate-400'}`}>
              {returnPct != null ? `${returnPct.toFixed(2)}%` : '—'}
            </div>
          </div>
        </div>
      )}

      <div className="card mb-6 grid grid-cols-2 gap-4 p-5 md:grid-cols-4">
        <Field label="Entry Price" value={formatCurrency(trade.entryPrice, settings.currency)} />
        <Field label="Exit Price" value={trade.exitPrice != null ? formatCurrency(trade.exitPrice, settings.currency) : '—'} />
        <Field label="Quantity" value={String(trade.quantity)} />
        <Field label="Fees" value={formatCurrency(trade.fees, settings.currency)} />
        <Field label="Stop Loss" value={trade.stopLoss != null ? formatCurrency(trade.stopLoss, settings.currency) : '—'} />
        <Field label="Take Profit" value={trade.takeProfit != null ? formatCurrency(trade.takeProfit, settings.currency) : '—'} />
        <Field label="Entry Date" value={formatDateTime(trade.entryDate)} />
        <Field label="Exit Date" value={formatDateTime(trade.exitDate)} />
      </div>

      <div className="card mb-6 p-5">
        <h2 className="mb-3 text-sm font-semibold">Context</h2>
        <div className="flex flex-wrap gap-4 text-sm">
          <Field label="Strategy" value={trade.strategy || '—'} />
          <Field label="Emotion" value={trade.emotion || '—'} />
        </div>
        {trade.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {trade.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                {tag}
              </span>
            ))}
          </div>
        )}
        {trade.notes && <p className="mt-4 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">{trade.notes}</p>}
      </div>

      {trade.screenshot && (
        <div className="card p-5">
          <h2 className="mb-3 text-sm font-semibold">Screenshot</h2>
          <img src={trade.screenshot} alt="Trade chart" className="w-full rounded-lg border border-slate-200 dark:border-slate-700" />
        </div>
      )}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-slate-400">{label}</div>
      <div className="font-medium capitalize">{value}</div>
    </div>
  );
}
