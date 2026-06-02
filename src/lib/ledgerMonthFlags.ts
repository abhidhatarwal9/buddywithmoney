// Per-month flags for ledgers, stored in localStorage so they're scoped to month/year.
// Used for "Hide from calculations (this month)" and "Settled this month".

export type LedgerMonthFlag = 'hidden' | 'settled';

export const flagKey = (kind: LedgerMonthFlag, ledgerId: string, year: number, month: number) =>
  `ledger_${kind}_${ledgerId}_${year}_${month}`;

export function getFlag(kind: LedgerMonthFlag, ledgerId: string, year: number, month: number): boolean {
  if (typeof localStorage === 'undefined') return false;
  return localStorage.getItem(flagKey(kind, ledgerId, year, month)) === '1';
}

export function setFlag(kind: LedgerMonthFlag, ledgerId: string, year: number, month: number, value: boolean) {
  if (typeof localStorage === 'undefined') return;
  const k = flagKey(kind, ledgerId, year, month);
  if (value) localStorage.setItem(k, '1');
  else localStorage.removeItem(k);
  // notify same-tab listeners
  try { window.dispatchEvent(new CustomEvent('ledger-flags-changed')); } catch {}
}

export function getFlaggedIds(
  kind: LedgerMonthFlag,
  ledgerIds: string[],
  year: number,
  month: number,
): Set<string> {
  const out = new Set<string>();
  for (const id of ledgerIds) if (getFlag(kind, id, year, month)) out.add(id);
  return out;
}
