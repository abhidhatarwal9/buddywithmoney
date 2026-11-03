// Pure Net Worth calculation helpers.

export interface NetWorthRow {
  id?: string;
  kind: 'asset' | 'liability';
  source: 'app' | 'manual';
  item_key?: string | null;
  label: string;
  amount: number;
  included: boolean;
}

export function computeNetWorth(items: NetWorthRow[]) {
  const assets = items
    .filter(i => i.kind === 'asset' && i.included)
    .reduce((s, i) => s + i.amount, 0);
  const liabilities = items
    .filter(i => i.kind === 'liability' && i.included)
    .reduce((s, i) => s + i.amount, 0);
  return { assets, liabilities, net: assets - liabilities };
}

export function splitByKind(items: NetWorthRow[]) {
  return {
    assetItems: items.filter(i => i.kind === 'asset'),
    liabilityItems: items.filter(i => i.kind === 'liability'),
  };
}
