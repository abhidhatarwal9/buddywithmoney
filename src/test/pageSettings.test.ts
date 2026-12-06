import { describe, expect, it } from 'vitest';
import {
  calculateDashboardTotals,
  DEFAULT_PAGE_SETTINGS,
  normalizePageSettings,
  pageForPath,
  visibleBottomTabs,
} from '@/lib/pageSettings';

describe('page visibility settings', () => {
  it('defaults all five data pages to enabled', () => {
    expect(Object.values(DEFAULT_PAGE_SETTINGS)).toEqual([true, true, true, true, true]);
  });

  it('keeps only Save, In, and Out in the bottom navigation', () => {
    expect(visibleBottomTabs(DEFAULT_PAGE_SETTINGS)).toEqual(['savings', 'incoming', 'outgoing']);
  });

  it('uses only incoming and outgoing balances when Budget and Transactions are disabled', () => {
    const enabled = normalizePageSettings({ budget: false, transactions: false });
    const result = calculateDashboardTotals(enabled, {
      incoming: 10000,
      outgoing: 2000,
      planned: 3000,
      spent: 1000,
    });

    expect(result).toMatchObject({
      incoming: 10000,
      outgoing: 2000,
      planned: 0,
      spent: 0,
      remaining: 8000,
      budgetRemaining: null,
      moneyToSpend: 8000,
      showPlanned: false,
      showSpent: false,
      showBudgetRemaining: false,
      showRemaining: false,
    });
  });

  it('maps nested pages to their controlling data page', () => {
    expect(pageForPath('/transactions/inbox')).toBe('transactions');
    expect(pageForPath('/incoming/ledger/123')).toBe('incoming');
    expect(pageForPath('/net-worth')).toBe('savings');
  });
});