import type { Trade } from '../types/trade';

const COLUMNS: (keyof Trade)[] = [
  'id',
  'symbol',
  'assetClass',
  'side',
  'status',
  'account',
  'entryDate',
  'exitDate',
  'entryPrice',
  'exitPrice',
  'quantity',
  'contractMultiplier',
  'fees',
  'stopLoss',
  'takeProfit',
  'strategy',
  'tags',
  'emotion',
  'notes',
  'createdAt',
  'updatedAt',
];

function csvEscape(value: unknown): string {
  if (value == null) return '';
  const str = Array.isArray(value) ? value.join('|') : String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function tradesToCsv(trades: Trade[]): string {
  const header = COLUMNS.join(',');
  const rows = trades.map((t) => COLUMNS.map((c) => csvEscape(t[c])).join(','));
  return [header, ...rows].join('\n');
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export function csvToTrades(csv: string): Trade[] {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const header = parseCsvLine(lines[0]);
  const now = new Date().toISOString();
  const trades: Trade[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i]);
    const row: Record<string, string> = {};
    header.forEach((h, idx) => {
      row[h] = values[idx] ?? '';
    });
    trades.push({
      id: row.id || crypto.randomUUID(),
      symbol: (row.symbol || '').toUpperCase(),
      assetClass: (row.assetClass as Trade['assetClass']) || 'stock',
      side: (row.side as Trade['side']) || 'long',
      status: (row.status as Trade['status']) || 'closed',
      account: row.account || 'Main',
      entryDate: row.entryDate || now,
      exitDate: row.exitDate || null,
      entryPrice: Number(row.entryPrice) || 0,
      exitPrice: row.exitPrice ? Number(row.exitPrice) : null,
      quantity: Number(row.quantity) || 0,
      contractMultiplier: Number(row.contractMultiplier) || 1,
      fees: Number(row.fees) || 0,
      stopLoss: row.stopLoss ? Number(row.stopLoss) : null,
      takeProfit: row.takeProfit ? Number(row.takeProfit) : null,
      strategy: row.strategy || '',
      tags: row.tags ? row.tags.split('|').filter(Boolean) : [],
      emotion: (row.emotion as Trade['emotion']) || '',
      notes: row.notes || '',
      screenshot: null,
      createdAt: row.createdAt || now,
      updatedAt: row.updatedAt || now,
    });
  }
  return trades;
}

export function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
