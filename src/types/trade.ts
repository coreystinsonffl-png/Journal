export type AssetClass = 'stock' | 'option' | 'futures' | 'forex' | 'crypto' | 'other';
export type Side = 'long' | 'short';
export type TradeStatus = 'open' | 'closed';
export type EmotionTag = 'confident' | 'fomo' | 'disciplined' | 'revenge' | 'anxious' | 'neutral' | 'greedy' | 'patient';

export interface Trade {
  id: string;
  symbol: string;
  assetClass: AssetClass;
  side: Side;
  status: TradeStatus;
  account: string;
  entryDate: string; // ISO datetime
  exitDate: string | null; // ISO datetime
  entryPrice: number;
  exitPrice: number | null;
  quantity: number;
  contractMultiplier: number;
  fees: number;
  stopLoss: number | null;
  takeProfit: number | null;
  strategy: string;
  tags: string[];
  emotion: EmotionTag | '';
  notes: string;
  screenshot: string | null; // data URI
  createdAt: string;
  updatedAt: string;
}

export type NewTrade = Omit<Trade, 'id' | 'createdAt' | 'updatedAt'>;

export interface JournalSettings {
  startingBalance: number;
  currency: string;
  darkMode: boolean;
}

export function emptyTrade(): NewTrade {
  const now = new Date();
  now.setSeconds(0, 0);
  const iso = now.toISOString().slice(0, 16);
  return {
    symbol: '',
    assetClass: 'stock',
    side: 'long',
    status: 'closed',
    account: 'Main',
    entryDate: iso,
    exitDate: iso,
    entryPrice: 0,
    exitPrice: 0,
    quantity: 0,
    contractMultiplier: 1,
    fees: 0,
    stopLoss: null,
    takeProfit: null,
    strategy: '',
    tags: [],
    emotion: '',
    notes: '',
    screenshot: null,
  };
}
