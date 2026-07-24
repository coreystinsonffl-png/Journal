import { Link } from 'react-router-dom';
import { useJournalStore } from '../store/useJournalStore';
import { IconChart } from './icons';

export default function EmptyState() {
  const loadDemoData = useJournalStore((s) => s.loadDemoData);

  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-slate-300 py-24 text-center dark:border-slate-700">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
        <IconChart width={28} height={28} />
      </div>
      <div>
        <h2 className="text-lg font-semibold">No trades yet</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-slate-400">
          Log your first trade to start tracking performance, or load sample data to explore the journal.
        </p>
      </div>
      <div className="flex gap-3">
        <Link to="/trades/new" className="btn-primary">
          Log a trade
        </Link>
        <button onClick={loadDemoData} className="btn-secondary">
          Load demo data
        </button>
      </div>
    </div>
  );
}
