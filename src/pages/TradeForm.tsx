import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useJournalStore } from '../store/useJournalStore';
import { emptyTrade, type AssetClass, type EmotionTag, type NewTrade, type Side, type Trade, type TradeStatus } from '../types/trade';
import { tradePnl, tradeRMultiple } from '../lib/calculations';
import { formatCurrency, pnlColor } from '../lib/format';
import { IconUpload, IconClose } from '../components/icons';

const ASSET_CLASSES: AssetClass[] = ['stock', 'option', 'futures', 'forex', 'crypto', 'other'];
const EMOTIONS: EmotionTag[] = ['confident', 'disciplined', 'patient', 'neutral', 'fomo', 'anxious', 'greedy', 'revenge'];

export default function TradeForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const trades = useJournalStore((s) => s.trades);
  const addTrade = useJournalStore((s) => s.addTrade);
  const updateTrade = useJournalStore((s) => s.updateTrade);
  const settings = useJournalStore((s) => s.settings);

  const editing = id ? trades.find((t) => t.id === id) : undefined;
  const [form, setForm] = useState<NewTrade>(() => (editing ? stripMeta(editing) : emptyTrade()));
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    if (editing) setForm(stripMeta(editing));
  }, [editing]);

  function set<K extends keyof NewTrade>(key: K, value: NewTrade[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  const previewTrade: Trade = useMemo(
    () => ({ ...form, id: 'preview', createdAt: '', updatedAt: '' }),
    [form],
  );
  const previewPnl = form.status === 'closed' ? tradePnl(previewTrade) : null;
  const previewR = form.status === 'closed' ? tradeRMultiple(previewTrade) : null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.symbol.trim()) {
      alert('Symbol is required');
      return;
    }
    const payload: NewTrade = {
      ...form,
      symbol: form.symbol.trim().toUpperCase(),
      exitDate: form.status === 'open' ? null : form.exitDate,
      exitPrice: form.status === 'open' ? null : form.exitPrice,
    };
    if (editing) {
      updateTrade(editing.id, payload);
      navigate(`/trades/${editing.id}`);
    } else {
      addTrade(payload);
      navigate('/trades');
    }
  }

  function addTag() {
    const tag = tagInput.trim();
    if (tag && !form.tags.includes(tag)) {
      set('tags', [...form.tags, tag]);
    }
    setTagInput('');
  }

  function removeTag(tag: string) {
    set('tags', form.tags.filter((t) => t !== tag));
  }

  function handleScreenshot(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => set('screenshot', reader.result as string);
    reader.readAsDataURL(file);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-xl font-semibold">{editing ? 'Edit Trade' : 'Log a Trade'}</h1>
      <p className="mb-6 text-sm text-slate-400">Record entry, exit, and context for this trade.</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <section className="card grid grid-cols-2 gap-4 p-5 md:grid-cols-4">
          <div className="col-span-2">
            <label className="label">Symbol *</label>
            <input className="input uppercase" value={form.symbol} onChange={(e) => set('symbol', e.target.value)} placeholder="AAPL" required />
          </div>
          <div>
            <label className="label">Asset Class</label>
            <select className="input" value={form.assetClass} onChange={(e) => set('assetClass', e.target.value as AssetClass)}>
              {ASSET_CLASSES.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Account</label>
            <input className="input" value={form.account} onChange={(e) => set('account', e.target.value)} placeholder="Main" />
          </div>

          <div>
            <label className="label">Side</label>
            <div className="flex overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700">
              {(['long', 'short'] as Side[]).map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => set('side', s)}
                  className={`flex-1 py-2 text-sm font-medium capitalize transition ${
                    form.side === s
                      ? s === 'long'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-rose-600 text-white'
                      : 'bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Status</label>
            <div className="flex overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700">
              {(['closed', 'open'] as TradeStatus[]).map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => set('status', s)}
                  className={`flex-1 py-2 text-sm font-medium capitalize transition ${
                    form.status === s ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Quantity</label>
            <input type="number" step="any" className="input" value={form.quantity} onChange={(e) => set('quantity', Number(e.target.value))} />
          </div>
          <div>
            <label className="label">Contract Multiplier</label>
            <input
              type="number"
              step="any"
              className="input"
              value={form.contractMultiplier}
              onChange={(e) => set('contractMultiplier', Number(e.target.value))}
            />
          </div>
        </section>

        <section className="card grid grid-cols-2 gap-4 p-5 md:grid-cols-4">
          <div>
            <label className="label">Entry Date</label>
            <input type="datetime-local" className="input" value={form.entryDate} onChange={(e) => set('entryDate', e.target.value)} />
          </div>
          <div>
            <label className="label">Entry Price</label>
            <input type="number" step="any" className="input" value={form.entryPrice} onChange={(e) => set('entryPrice', Number(e.target.value))} />
          </div>
          <div>
            <label className="label">Exit Date</label>
            <input
              type="datetime-local"
              className="input"
              value={form.exitDate ?? ''}
              disabled={form.status === 'open'}
              onChange={(e) => set('exitDate', e.target.value)}
            />
          </div>
          <div>
            <label className="label">Exit Price</label>
            <input
              type="number"
              step="any"
              className="input"
              value={form.exitPrice ?? ''}
              disabled={form.status === 'open'}
              onChange={(e) => set('exitPrice', Number(e.target.value))}
            />
          </div>
          <div>
            <label className="label">Stop Loss</label>
            <input
              type="number"
              step="any"
              className="input"
              value={form.stopLoss ?? ''}
              onChange={(e) => set('stopLoss', e.target.value === '' ? null : Number(e.target.value))}
            />
          </div>
          <div>
            <label className="label">Take Profit</label>
            <input
              type="number"
              step="any"
              className="input"
              value={form.takeProfit ?? ''}
              onChange={(e) => set('takeProfit', e.target.value === '' ? null : Number(e.target.value))}
            />
          </div>
          <div>
            <label className="label">Fees / Commissions</label>
            <input type="number" step="any" className="input" value={form.fees} onChange={(e) => set('fees', Number(e.target.value))} />
          </div>
          <div className="flex flex-col justify-end">
            {previewPnl != null && (
              <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800">
                <div className="text-xs text-slate-400">Est. P&amp;L</div>
                <div className={`font-semibold ${pnlColor(previewPnl)}`}>
                  {formatCurrency(previewPnl, settings.currency)}
                  {previewR != null && <span className="ml-2 text-xs font-normal">({previewR.toFixed(2)}R)</span>}
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="card flex flex-col gap-4 p-5">
          <div>
            <label className="label">Strategy / Setup</label>
            <input className="input" value={form.strategy} onChange={(e) => set('strategy', e.target.value)} placeholder="Breakout, Pullback, …" />
          </div>
          <div>
            <label className="label">Emotion / Mindset</label>
            <select className="input" value={form.emotion} onChange={(e) => set('emotion', e.target.value as EmotionTag | '')}>
              <option value="">Not specified</option>
              {EMOTIONS.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Tags</label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {form.tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                  {tag}
                  <button type="button" onClick={() => removeTag(tag)}>
                    <IconClose width={12} height={12} />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                className="input"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder="Add a tag and press Enter"
              />
              <button type="button" onClick={addTag} className="btn-secondary">
                Add
              </button>
            </div>
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea
              className="input min-h-[100px]"
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
              placeholder="What was the setup? What went right or wrong? Lessons learned…"
            />
          </div>
          <div>
            <label className="label">Screenshot</label>
            {form.screenshot ? (
              <div className="relative inline-block">
                <img src={form.screenshot} alt="Trade screenshot" className="max-h-48 rounded-lg border border-slate-200 dark:border-slate-700" />
                <button
                  type="button"
                  onClick={() => set('screenshot', null)}
                  className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-white"
                >
                  <IconClose width={14} height={14} />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-4 py-6 text-sm text-slate-400 hover:border-indigo-400 hover:text-indigo-500 dark:border-slate-700">
                <IconUpload width={18} height={18} />
                Upload a chart screenshot
                <input type="file" accept="image/*" className="hidden" onChange={handleScreenshot} />
              </label>
            )}
          </div>
        </section>

        <div className="flex justify-end gap-3">
          <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button type="submit" className="btn-primary">
            {editing ? 'Save Changes' : 'Save Trade'}
          </button>
        </div>
      </form>
    </div>
  );
}

function stripMeta(trade: Trade): NewTrade {
  const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = trade;
  return rest;
}
