import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

/**
 * "Current Value" mode: when enabled, savings/investment totals are shown with
 * estimated returns grown from each entry's month/year at the return rate
 * (compounded monthly). Persisted per device.
 *
 * Per-category overrides: each investment category (s.type) can have its own
 * enabled/rate. An override wins over the global setting; categories without an
 * override inherit the global one.
 */
interface CategoryOverride { enabled: boolean; rate: number }

interface CurrentValueCtx {
  enabled: boolean;
  rate: number;
  setEnabled: (v: boolean) => void;
  setRate: (v: number) => void;
  /** Effective setting for a category (or the global one when no category). */
  getSetting: (category?: string) => { on: boolean; rate: number };
  setCategoryEnabled: (category: string, v: boolean) => void;
  setCategoryRate: (category: string, v: number) => void;
  /** Grow `amount` saved in `fromMonth`/`fromYear` to today at the return rate. */
  project: (amount: number, fromMonth: number, fromYear: number, category?: string) => number;
  projectEntries: (entries: { amount_invested: number | string; month: number; year: number }[]) => number;
}

const Ctx = createContext<CurrentValueCtx | null>(null);
const STORAGE_KEY = 'bwm_current_value';

function readStored(): { enabled: boolean; rate: number; categories: Record<string, CategoryOverride> } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        enabled: !!p.enabled,
        rate: Number(p.rate) > 0 ? Number(p.rate) : 10,
        categories: p.categories && typeof p.categories === 'object' ? p.categories : {},
      };
    }
  } catch { /* ignore */ }
  return { enabled: false, rate: 10, categories: {} };
}

export function CurrentValueProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState(readStored);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(stored)); } catch { /* ignore */ }
  }, [stored]);

  const setEnabled = useCallback((v: boolean) => setStored(s => ({ ...s, enabled: v })), []);
  const setRate = useCallback((v: number) => setStored(s => ({ ...s, rate: v })), []);

  const getSetting = useCallback((category?: string) => {
    if (!category) return { on: stored.enabled, rate: stored.rate };
    const o = stored.categories[category];
    return o ? { on: o.enabled, rate: o.rate > 0 ? o.rate : stored.rate } : { on: stored.enabled, rate: stored.rate };
  }, [stored]);

  const setCategoryEnabled = useCallback((category: string, v: boolean) => {
    setStored(s => {
      const cur = s.categories[category];
      return { ...s, categories: { ...s.categories, [category]: { enabled: v, rate: cur?.rate > 0 ? cur.rate : s.rate } } };
    });
  }, []);

  const setCategoryRate = useCallback((category: string, v: number) => {
    setStored(s => {
      const cur = s.categories[category];
      const on = cur ? cur.enabled : s.enabled;
      return { ...s, categories: { ...s.categories, [category]: { enabled: on, rate: Math.max(0, v) } } };
    });
  }, []);

  const project = useCallback((amount: number, fromMonth: number, fromYear: number, category?: string) => {
    const { rate } = getSetting(category);
    const now = new Date();
    const months = (now.getFullYear() - fromYear) * 12 + (now.getMonth() + 1 - fromMonth);
    if (!isFinite(amount)) return 0;
    if (months <= 0) return amount;
    return amount * Math.pow(1 + rate / 100 / 12, months);
  }, [getSetting]);

  const projectEntries = useCallback((entries: { amount_invested: number | string; month: number; year: number }[]) => {
    return entries.reduce((s, e) => s + project(Number(e.amount_invested), e.month, e.year), 0);
  }, [project]);

  return (
    <Ctx.Provider value={{ enabled: stored.enabled, rate: stored.rate, setEnabled, setRate, getSetting, setCategoryEnabled, setCategoryRate, project, projectEntries }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCurrentValue(): CurrentValueCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCurrentValue must be used inside CurrentValueProvider');
  return ctx;
}
