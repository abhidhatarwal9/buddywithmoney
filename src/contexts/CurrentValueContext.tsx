import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

/**
 * "Current Value" mode: when enabled, savings/investment totals are shown with
 * estimated returns grown from each entry's month/year at the user's return rate
 * (compounded monthly). Persisted per device.
 */
interface CurrentValueCtx {
  enabled: boolean;
  rate: number;
  setEnabled: (v: boolean) => void;
  setRate: (v: number) => void;
  /** Grow `amount` saved in `fromMonth`/`fromYear` to today at the return rate. */
  project: (amount: number, fromMonth: number, fromYear: number) => number;
  projectEntries: (entries: { amount_invested: number | string; month: number; year: number }[]) => number;
}

const Ctx = createContext<CurrentValueCtx | null>(null);
const STORAGE_KEY = 'bwm_current_value';

function readStored(): { enabled: boolean; rate: number } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return { enabled: !!p.enabled, rate: Number(p.rate) > 0 ? Number(p.rate) : 10 };
    }
  } catch { /* ignore */ }
  return { enabled: false, rate: 10 };
}

export function CurrentValueProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState(readStored);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(stored)); } catch { /* ignore */ }
  }, [stored]);

  const setEnabled = useCallback((v: boolean) => setStored(s => ({ ...s, enabled: v })), []);
  const setRate = useCallback((v: number) => setStored(s => ({ ...s, rate: v })), []);

  const project = useCallback((amount: number, fromMonth: number, fromYear: number) => {
    const now = new Date();
    const months = (now.getFullYear() - fromYear) * 12 + (now.getMonth() + 1 - fromMonth);
    if (!isFinite(amount)) return 0;
    if (months <= 0) return amount;
    return amount * Math.pow(1 + stored.rate / 100 / 12, months);
  }, [stored.rate]);

  const projectEntries = useCallback((entries: { amount_invested: number | string; month: number; year: number }[]) => {
    return entries.reduce((s, e) => s + project(Number(e.amount_invested), e.month, e.year), 0);
  }, [project]);

  return (
    <Ctx.Provider value={{ enabled: stored.enabled, rate: stored.rate, setEnabled, setRate, project, projectEntries }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCurrentValue(): CurrentValueCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCurrentValue must be used inside CurrentValueProvider');
  return ctx;
}
