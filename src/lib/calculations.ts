import type { Trade } from '../types/trade';

export function tradePnl(trade: Trade): number {
  if (trade.exitPrice == null) return 0;
  const gross =
    trade.side === 'long'
      ? (trade.exitPrice - trade.entryPrice) * trade.quantity * trade.contractMultiplier
      : (trade.entryPrice - trade.exitPrice) * trade.quantity * trade.contractMultiplier;
  return gross - trade.fees;
}

export function tradeRMultiple(trade: Trade): number | null {
  if (trade.stopLoss == null || trade.exitPrice == null) return null;
  const risk = Math.abs(trade.entryPrice - trade.stopLoss) * trade.quantity * trade.contractMultiplier;
  if (risk === 0) return null;
  return tradePnl(trade) / risk;
}

export function tradeReturnPct(trade: Trade): number | null {
  if (trade.exitPrice == null || trade.entryPrice === 0) return null;
  const pct = ((trade.exitPrice - trade.entryPrice) / trade.entryPrice) * 100;
  return trade.side === 'long' ? pct : -pct;
}

export function isWin(trade: Trade): boolean {
  return tradePnl(trade) > 0;
}

export function closedTrades(trades: Trade[]): Trade[] {
  return trades.filter((t) => t.status === 'closed' && t.exitPrice != null);
}

export interface JournalStats {
  totalTrades: number;
  closedCount: number;
  openCount: number;
  wins: number;
  losses: number;
  breakeven: number;
  winRate: number;
  totalPnl: number;
  grossProfit: number;
  grossLoss: number;
  profitFactor: number | null;
  avgWin: number;
  avgLoss: number;
  avgTrade: number;
  expectancy: number;
  largestWin: number;
  largestLoss: number;
  avgR: number | null;
  currentStreak: { type: 'win' | 'loss' | 'none'; count: number };
  bestStreak: number;
  worstStreak: number;
}

export function computeStats(trades: Trade[]): JournalStats {
  const closed = closedTrades(trades).sort(
    (a, b) => new Date(a.exitDate!).getTime() - new Date(b.exitDate!).getTime(),
  );
  const pnls = closed.map(tradePnl);
  const wins = pnls.filter((p) => p > 0);
  const losses = pnls.filter((p) => p < 0);
  const breakeven = pnls.filter((p) => p === 0).length;

  const grossProfit = wins.reduce((a, b) => a + b, 0);
  const grossLoss = Math.abs(losses.reduce((a, b) => a + b, 0));
  const totalPnl = pnls.reduce((a, b) => a + b, 0);

  const rValues = closed.map(tradeRMultiple).filter((r): r is number => r != null);

  let currentStreakType: 'win' | 'loss' | 'none' = 'none';
  let currentStreakCount = 0;
  let bestStreak = 0;
  let worstStreak = 0;
  let runType: 'win' | 'loss' | 'none' = 'none';
  let runCount = 0;
  for (const p of pnls) {
    const t = p > 0 ? 'win' : p < 0 ? 'loss' : 'none';
    if (t === runType) {
      runCount += 1;
    } else {
      runType = t;
      runCount = 1;
    }
    if (t === 'win') bestStreak = Math.max(bestStreak, runCount);
    if (t === 'loss') worstStreak = Math.max(worstStreak, runCount);
  }
  if (pnls.length > 0) {
    currentStreakType = runType;
    currentStreakCount = runCount;
  }

  return {
    totalTrades: trades.length,
    closedCount: closed.length,
    openCount: trades.length - closed.length,
    wins: wins.length,
    losses: losses.length,
    breakeven,
    winRate: closed.length ? (wins.length / closed.length) * 100 : 0,
    totalPnl,
    grossProfit,
    grossLoss,
    profitFactor: grossLoss === 0 ? (grossProfit > 0 ? null : 0) : grossProfit / grossLoss,
    avgWin: wins.length ? grossProfit / wins.length : 0,
    avgLoss: losses.length ? -grossLoss / losses.length : 0,
    avgTrade: closed.length ? totalPnl / closed.length : 0,
    expectancy: closed.length ? totalPnl / closed.length : 0,
    largestWin: wins.length ? Math.max(...wins) : 0,
    largestLoss: losses.length ? Math.min(...losses) : 0,
    avgR: rValues.length ? rValues.reduce((a, b) => a + b, 0) / rValues.length : null,
    currentStreak: { type: currentStreakType, count: currentStreakCount },
    bestStreak,
    worstStreak,
  };
}

export interface EquityPoint {
  date: string;
  balance: number;
  pnl: number;
  cumPnl: number;
}

export function computeEquityCurve(trades: Trade[], startingBalance: number): EquityPoint[] {
  const closed = closedTrades(trades).sort(
    (a, b) => new Date(a.exitDate!).getTime() - new Date(b.exitDate!).getTime(),
  );
  let running = startingBalance;
  let cum = 0;
  const points: EquityPoint[] = [{ date: 'Start', balance: startingBalance, pnl: 0, cumPnl: 0 }];
  for (const t of closed) {
    const pnl = tradePnl(t);
    running += pnl;
    cum += pnl;
    points.push({
      date: new Date(t.exitDate!).toLocaleDateString(),
      balance: running,
      pnl,
      cumPnl: cum,
    });
  }
  return points;
}

export function groupPnlByDay(trades: Trade[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const t of closedTrades(trades)) {
    const key = new Date(t.exitDate!).toISOString().slice(0, 10);
    map.set(key, (map.get(key) ?? 0) + tradePnl(t));
  }
  return map;
}

export function groupBy<T extends string>(
  trades: Trade[],
  keyFn: (t: Trade) => T,
): Record<string, { pnl: number; count: number; wins: number }> {
  const out: Record<string, { pnl: number; count: number; wins: number }> = {};
  for (const t of closedTrades(trades)) {
    const key = keyFn(t) || 'Unspecified';
    if (!out[key]) out[key] = { pnl: 0, count: 0, wins: 0 };
    const pnl = tradePnl(t);
    out[key].pnl += pnl;
    out[key].count += 1;
    if (pnl > 0) out[key].wins += 1;
  }
  return out;
}
