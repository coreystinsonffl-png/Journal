import { useRef, useState } from 'react';
import { useJournalStore } from '../store/useJournalStore';
import { csvToTrades, downloadFile, tradesToCsv } from '../lib/csv';
import { IconDownload, IconUpload } from '../components/icons';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD'];

export default function Settings() {
  const trades = useJournalStore((s) => s.trades);
  const settings = useJournalStore((s) => s.settings);
  const updateSettings = useJournalStore((s) => s.updateSettings);
  const importTrades = useJournalStore((s) => s.importTrades);
  const clearAll = useJournalStore((s) => s.clearAll);
  const loadDemoData = useJournalStore((s) => s.loadDemoData);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  function handleExport() {
    const csv = tradesToCsv(trades);
    downloadFile(`trading-journal-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv');
  }

  function handleImportClick() {
    fileInputRef.current?.click();
  }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = csvToTrades(String(reader.result));
        const mode = confirm(
          `Import ${imported.length} trade(s)?\n\nOK = merge with existing trades\nCancel = replace all existing trades`,
        )
          ? 'merge'
          : 'replace';
        importTrades(imported, mode);
        setImportMsg(`Imported ${imported.length} trade(s) (${mode}).`);
      } catch {
        setImportMsg('Failed to parse CSV file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function handleClearAll() {
    if (confirm('Delete ALL trades? This cannot be undone.')) {
      clearAll();
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Settings</h1>
        <p className="text-sm text-slate-400">Manage account preferences and your journal data</p>
      </div>

      <section className="card p-5">
        <h2 className="mb-4 text-sm font-semibold">Account</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Starting Balance</label>
            <input
              type="number"
              step="any"
              className="input"
              value={settings.startingBalance}
              onChange={(e) => updateSettings({ startingBalance: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="label">Currency</label>
            <select className="input" value={settings.currency} onChange={(e) => updateSettings({ currency: e.target.value })}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="card p-5">
        <h2 className="mb-1 text-sm font-semibold">Import / Export</h2>
        <p className="mb-4 text-xs text-slate-400">Back up your trades to CSV, or import trades from a spreadsheet.</p>
        <div className="flex flex-wrap gap-3">
          <button onClick={handleExport} className="btn-secondary" disabled={trades.length === 0}>
            <IconDownload width={16} height={16} />
            Export CSV ({trades.length})
          </button>
          <button onClick={handleImportClick} className="btn-secondary">
            <IconUpload width={16} height={16} />
            Import CSV
          </button>
          <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleFile} />
        </div>
        {importMsg && <p className="mt-3 text-xs text-slate-400">{importMsg}</p>}
      </section>

      <section className="card p-5">
        <h2 className="mb-1 text-sm font-semibold">Sample Data</h2>
        <p className="mb-4 text-xs text-slate-400">Populate the journal with 60 generated demo trades to explore the app.</p>
        <button onClick={loadDemoData} className="btn-secondary">
          Load demo data
        </button>
      </section>

      <section className="card border-rose-200 p-5 dark:border-rose-900/50">
        <h2 className="mb-1 text-sm font-semibold text-rose-600 dark:text-rose-400">Danger Zone</h2>
        <p className="mb-4 text-xs text-slate-400">Permanently delete all trades from this browser's storage.</p>
        <button onClick={handleClearAll} className="btn-danger" disabled={trades.length === 0}>
          Delete all trades
        </button>
      </section>

      <p className="text-center text-xs text-slate-400">
        Data is stored locally in your browser (localStorage). Export a CSV backup regularly.
      </p>
    </div>
  );
}
