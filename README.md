# TradeJournal

A detailed trading journal web app for logging trades and analyzing performance. Built with React, TypeScript, Vite, and Tailwind CSS. All data is stored locally in the browser (`localStorage`) — no backend required.

## Features

- **Dashboard** — account balance, total P&L, win rate, profit factor, avg win/loss, expectancy, equity curve chart, streaks, and recent trades.
- **Trade Log** — searchable, filterable, sortable table of every trade with bulk delete.
- **Trade form** — log entries with symbol, asset class, side, quantity, entry/exit price & date, stop-loss/take-profit, fees, strategy, tags, emotion/mindset, notes, and a chart screenshot upload. Live P&L/R-multiple preview while you type.
- **Trade detail** — full breakdown of a single trade including P&L, R-multiple, return %, and the attached screenshot.
- **Calendar** — monthly heatmap of daily P&L, click a day to see that day's trades.
- **Analytics** — P&L broken down by symbol, strategy, tag, and day of week; win rate by emotion/mindset; strategy performance table.
- **Settings** — starting balance & currency, CSV export/import (merge or replace), demo data seeding, and a danger zone to clear all trades.
- Dark/light mode, responsive layout (desktop sidebar + mobile bottom nav).

## Development

```bash
npm install
npm run dev      # start dev server
npm run build     # typecheck + production build
npm run lint      # oxlint
```

## Data model

Trades are stored as a flat list in `localStorage` under the `trading-journal-storage` key (via Zustand's persist middleware). P&L, R-multiple, and return % are derived on read from entry/exit price, quantity, contract multiplier, fees, and stop-loss — nothing is double-stored. See `src/types/trade.ts` and `src/lib/calculations.ts`.
