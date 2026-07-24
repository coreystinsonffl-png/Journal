import type { Trade } from '../types/trade';

const SYMBOLS = ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'SPY', 'QQQ', 'AMD', 'META', 'AMZN', 'BTC-USD'];
const STRATEGIES = ['Breakout', 'Pullback', 'Mean Reversion', 'Momentum', 'Gap and Go', 'Trend Following'];
const TAGS = ['premarket', 'earnings', 'news-catalyst', 'high-volume', 'a-plus-setup', 'FOMC'];
const EMOTIONS: Trade['emotion'][] = ['confident', 'disciplined', 'fomo', 'anxious', 'patient', 'neutral', 'greedy'];

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}
function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateDemoTrades(count = 60): Trade[] {
  const trades: Trade[] = [];
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  for (let i = 0; i < count; i++) {
    const daysAgo = Math.floor(rand(0, 90));
    const entryTime = now - daysAgo * dayMs - Math.floor(rand(0, 6)) * 3600_000;
    const holdHours = rand(0.25, 30);
    const exitTime = entryTime + holdHours * 3600_000;

    const side: Trade['side'] = Math.random() > 0.35 ? 'long' : 'short';
    const entryPrice = rand(10, 500);
    const winBias = Math.random() > 0.42; // slightly positive edge
    const moveRatio = winBias ? rand(0.005, 0.06) : -rand(0.005, 0.045);
    const exitPrice = Math.max(0.5, entryPrice * (1 + (side === 'long' ? moveRatio : -moveRatio)));
    const quantity = Math.floor(rand(5, 300));
    const stopDistance = entryPrice * rand(0.01, 0.03);
    const stopLoss = side === 'long' ? entryPrice - stopDistance : entryPrice + stopDistance;

    const entryDate = new Date(entryTime).toISOString().slice(0, 16);
    const exitDate = new Date(exitTime).toISOString().slice(0, 16);
    const createdAt = new Date(entryTime).toISOString();

    trades.push({
      id: crypto.randomUUID(),
      symbol: pick(SYMBOLS),
      assetClass: Math.random() > 0.85 ? 'crypto' : Math.random() > 0.7 ? 'option' : 'stock',
      side,
      status: 'closed',
      account: Math.random() > 0.8 ? 'Sim' : 'Main',
      entryDate,
      exitDate,
      entryPrice: Number(entryPrice.toFixed(2)),
      exitPrice: Number(exitPrice.toFixed(2)),
      quantity,
      contractMultiplier: 1,
      fees: Number(rand(0.5, 8).toFixed(2)),
      stopLoss: Number(stopLoss.toFixed(2)),
      takeProfit: null,
      strategy: pick(STRATEGIES),
      tags: Math.random() > 0.5 ? [pick(TAGS)] : [pick(TAGS), pick(TAGS)],
      emotion: pick(EMOTIONS),
      notes: '',
      screenshot: null,
      createdAt,
      updatedAt: createdAt,
    });
  }

  return trades.sort((a, b) => new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime());
}
