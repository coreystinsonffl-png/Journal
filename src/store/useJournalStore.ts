import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { JournalSettings, NewTrade, Trade } from '../types/trade';
import { generateDemoTrades } from '../lib/demoData';

interface JournalState {
  trades: Trade[];
  settings: JournalSettings;
  hasSeenWelcome: boolean;
  addTrade: (trade: NewTrade) => void;
  updateTrade: (id: string, trade: NewTrade) => void;
  deleteTrade: (id: string) => void;
  deleteTrades: (ids: string[]) => void;
  importTrades: (trades: Trade[], mode: 'replace' | 'merge') => void;
  clearAll: () => void;
  loadDemoData: () => void;
  updateSettings: (settings: Partial<JournalSettings>) => void;
  toggleDarkMode: () => void;
}

const defaultSettings: JournalSettings = {
  startingBalance: 10000,
  currency: 'USD',
  darkMode: true,
};

export const useJournalStore = create<JournalState>()(
  persist(
    (set, get) => ({
      trades: [],
      settings: defaultSettings,
      hasSeenWelcome: false,

      addTrade: (trade) => {
        const now = new Date().toISOString();
        const newTrade: Trade = { ...trade, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
        set({ trades: [newTrade, ...get().trades] });
      },

      updateTrade: (id, trade) => {
        const now = new Date().toISOString();
        set({
          trades: get().trades.map((t) => (t.id === id ? { ...trade, id, createdAt: t.createdAt, updatedAt: now } : t)),
        });
      },

      deleteTrade: (id) => set({ trades: get().trades.filter((t) => t.id !== id) }),

      deleteTrades: (ids) => {
        const idSet = new Set(ids);
        set({ trades: get().trades.filter((t) => !idSet.has(t.id)) });
      },

      importTrades: (trades, mode) => {
        if (mode === 'replace') {
          set({ trades });
        } else {
          const existingIds = new Set(get().trades.map((t) => t.id));
          const merged = [...get().trades, ...trades.filter((t) => !existingIds.has(t.id))];
          set({ trades: merged });
        }
      },

      clearAll: () => set({ trades: [] }),

      loadDemoData: () => set({ trades: generateDemoTrades() }),

      updateSettings: (settings) => set({ settings: { ...get().settings, ...settings } }),

      toggleDarkMode: () => set({ settings: { ...get().settings, darkMode: !get().settings.darkMode } }),
    }),
    { name: 'trading-journal-storage' },
  ),
);
