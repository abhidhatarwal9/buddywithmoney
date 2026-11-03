import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useAllSavings } from '@/hooks/useSavings';
import { useCurrentValue } from '@/contexts/CurrentValueContext';
import { useNetWorthItems } from '@/hooks/useNetWorth';
import { computeNetWorth, splitByKind, type NetWorthRow } from '@/lib/netWorth';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { ArrowLeft, Pencil, Check, Trash2, Plus, Scale, Landmark, CreditCard, Sparkles } from 'lucide-react';

interface AppSource {
  key: string;
  label: string;
  kind: 'asset' | 'liability';
  value: number;
}

export default function NetWorth() {
  const nav = useNavigate();
  const { user } = useAuth();
  const { formatAmount } = useCurrency();
  const { data: allSavings } = useAllSavings();
  const { project } = useCurrentValue();
  const { data: items, upsertAppItem, addManual, update, remove } = useNetWorthItems();
  const [editing, setEditing] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [editItem, setEditItem] = useState<{ id: string; label: string; kind: 'asset' | 'liability'; amount: string } | null>(null);
  const [form, setForm] = useState<{ kind: 'asset' | 'liability'; label: string; amount: string }>({ kind: 'asset', label: '', amount: '' });

  // Ledger balances: unsettled lended = people owe me (asset); borrowed = I owe (liability)
  const ledgerQ = useQuery({
    queryKey: ['networth_ledger_sums', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('ledger_entries' as any).select('ledger_type, amount, is_settled');
      if (error) throw error;
      let lended = 0;
      let borrowed = 0;
      (data as any[]).forEach(r => {
        if (r.is_settled) return;
        const a = Number(r.amount) || 0;
        if (r.ledger_type === 'lended') lended += a;
        else if (r.ledger_type === 'borrowed') borrowed += a;
      });
      return { lended, borrowed };
    },
    enabled: !!user,
  });

  // Savings & investments grouped by type, at current value when enabled
  const savingsByType = useMemo(() => {
    const m: Record<string, number> = {};
    (allSavings || []).forEach(s => {
      if (s.type === 'Other') return;
      m[s.type] = (m[s.type] || 0) + project(Number(s.amount_invested), s.month, s.year, s.type);
    });
    return m;
  }, [allSavings, project]);

  const appSources: AppSource[] = useMemo(() => {
    const rows: AppSource[] = Object.entries(savingsByType)
      .sort((a, b) => b[1] - a[1])
      .map(([type, v]) => ({ key: `savings:${type}`, label: type, kind: 'asset', value: v }));
    rows.push({ key: 'ledger:lended', label: 'Money people owe you', kind: 'asset', value: ledgerQ.data?.lended ?? 0 });
    rows.push({ key: 'ledger:borrowed', label: 'Money you owe', kind: 'liability', value: ledgerQ.data?.borrowed ?? 0 });
    return rows;
  }, [savingsByType, ledgerQ.data]);

  const isIncluded = (key: string) => (items || []).find(i => i.source === 'app' && i.item_key === key)?.included ?? true;

  const rows: NetWorthRow[] = useMemo(() => {
    const appRows: NetWorthRow[] = appSources.map(s => ({
      kind: s.kind, source: 'app', item_key: s.key, label: s.label, amount: s.value, included: isIncluded(s.key),
    }));
    const manualRows: NetWorthRow[] = (items || [])
      .filter(i => i.source === 'manual')
      .map(i => ({ id: i.id, kind: i.kind, source: 'manual', label: i.label, amount: Number(i.amount), included: i.included }));
    return [...appRows, ...manualRows];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appSources, items]);

  const { assets, liabilities, net } = computeNetWorth(rows);
  const { assetItems, liabilityItems } = splitByKind(rows);

  const toggleApp = (s: AppSource) => {
    upsertAppItem.mutate({ item_key: s.key, label: s.label, kind: s.kind, included: !isIncluded(s.key) });
  };

  const addManualItem = () => {
    const amount = Number(form.amount);
    if (!form.label.trim() || !Number.isFinite(amount)) return;
    addManual.mutate({ label: form.label.trim(), kind: form.kind, amount });
    setForm({ kind: 'asset', label: '', amount: '' });
    setManualOpen(false);
  };

  const saveEdit = () => {
    if (!editItem) return;
    const amount = Number(editItem.amount);
    if (!editItem.label.trim() || !Number.isFinite(amount)) return;
    update.mutate({ id: editItem.id, label: editItem.label.trim(), kind: editItem.kind, amount });
    setEditItem(null);
  };

  const RowList = ({ list }: { list: NetWorthRow[] }) => (
    <div className="divide-y divide-border/40">
      {list.length === 0 && <p className="px-4 py-3 text-xs text-muted-foreground">Nothing here yet.</p>}
      {list.map(r => (
        <div key={r.item_key ?? r.id} className="flex items-center justify-between px-4 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            {r.kind === 'asset'
              ? <Landmark className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              : <CreditCard className="w-3.5 h-3.5 text-rose-500 shrink-0" />}
            <span className="text-sm truncate">{r.label}</span>
            {r.source === 'app' && <Sparkles className="w-3 h-3 text-violet-400 shrink-0" />}
          </div>
          {editing && r.source === 'manual' ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <button onClick={() => setEditItem({ id: r.id!, label: r.label, kind: r.kind, amount: String(r.amount) })}
                className="p-1.5 rounded-lg hover:bg-muted/60 active:scale-90"><Pencil className="w-3.5 h-3.5 text-muted-foreground" /></button>
              <button onClick={() => remove.mutate(r.id!)}
                className="p-1.5 rounded-lg hover:bg-rose-500/10 active:scale-90"><Trash2 className="w-3.5 h-3.5 text-rose-500" /></button>
            </div>
          ) : (
            <span className={`text-sm font-semibold shrink-0 ${r.kind === 'asset' ? 'text-emerald-600' : 'text-rose-600'}`}>
              {formatAmount(r.amount)}
            </span>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-30 bg-background/85 backdrop-blur-xl border-b border-border/40">
        <div className="max-w-md mx-auto flex items-center justify-between px-3 py-3 gap-2">
          <button onClick={() => nav(-1)} className="p-2 -ml-2 rounded-full hover:bg-muted/60 active:scale-90 transition"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="text-base font-semibold flex-1 text-center bg-gradient-to-r from-emerald-500 to-teal-400 bg-clip-text text-transparent">Net Worth</h1>
          <Button
            variant={editing ? 'default' : 'outline'}
            size="sm"
            className="h-8 rounded-full text-xs gap-1"
            onClick={() => setEditing(e => !e)}
          >
            {editing ? <><Check className="w-3.5 h-3.5" />Done</> : <><Pencil className="w-3.5 h-3.5" />Edit</>}
          </Button>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 py-4 space-y-4">
        {/* Hero */}
        <Card className="border-0 shadow-md rounded-3xl bg-gradient-to-br from-emerald-500/15 via-teal-500/15 to-cyan-500/15">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-400 flex items-center justify-center shadow"><Scale className="w-6 h-6 text-white" /></div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Net Worth</p>
                <p className="text-3xl font-extrabold bg-gradient-to-r from-emerald-500 to-teal-400 bg-clip-text text-transparent">{formatAmount(net)}</p>
              </div>
            </div>
            <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
              <span>Assets <b className="text-emerald-600">{formatAmount(assets)}</b></span>
              <span>Liabilities <b className="text-rose-600">{formatAmount(liabilities)}</b></span>
            </div>
          </CardContent>
        </Card>

        {editing ? (
          <>
            {/* Auto-tracked sources */}
            <Card className="border-0 shadow-sm rounded-2xl">
              <CardContent className="p-0">
                <div className="px-4 py-3 border-b border-border/40">
                  <p className="text-sm font-semibold">Auto-tracked from your app</p>
                  <p className="text-[10px] text-muted-foreground">Toggle what counts toward your net worth</p>
                </div>
                <div className="divide-y divide-border/40">
                  {appSources.map(s => (
                    <div key={s.key} className={`flex items-center justify-between px-4 py-2.5 ${!isIncluded(s.key) ? 'opacity-50' : ''}`}>
                      <div className="min-w-0">
                        <p className="text-sm truncate">{s.label}</p>
                        <p className={`text-[10px] ${s.kind === 'asset' ? 'text-emerald-600' : 'text-rose-600'}`}>{formatAmount(s.value)}</p>
                      </div>
                      <Switch checked={isIncluded(s.key)} onCheckedChange={() => toggleApp(s)} />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Manual items */}
            <Card className="border-0 shadow-sm rounded-2xl">
              <CardContent className="p-0">
                <div className="px-4 py-3 border-b border-border/40 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">Your own items</p>
                    <p className="text-[10px] text-muted-foreground">Anything else you own or owe</p>
                  </div>
                  <Button size="sm" className="h-8 rounded-full text-xs gap-1" onClick={() => setManualOpen(true)}>
                    <Plus className="w-3.5 h-3.5" />Add
                  </Button>
                </div>
                <RowList list={(items || []).filter(i => i.source === 'manual').map(i => ({ id: i.id, kind: i.kind, source: 'manual', label: i.label, amount: Number(i.amount), included: i.included }))} />
              </CardContent>
            </Card>
          </>
        ) : (
          <>
            <Card className="border-0 shadow-sm rounded-2xl">
              <CardContent className="p-0">
                <div className="px-4 py-3 border-b border-border/40"><p className="text-sm font-semibold text-emerald-600">Assets</p></div>
                <RowList list={assetItems} />
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm rounded-2xl">
              <CardContent className="p-0">
                <div className="px-4 py-3 border-b border-border/40"><p className="text-sm font-semibold text-rose-600">Liabilities</p></div>
                <RowList list={liabilityItems} />
              </CardContent>
            </Card>
            <p className="text-center text-[11px] text-muted-foreground">Tap Edit to choose what counts and add your own items.</p>
          </>
        )}
      </div>

      {/* Add manual item */}
      <Dialog open={manualOpen} onOpenChange={setManualOpen}>
        <DialogContent className="rounded-3xl max-w-[92vw]">
          <DialogHeader><DialogTitle className="text-base">Add item</DialogTitle></DialogHeader>
          <div className="flex gap-2">
            {(['asset', 'liability'] as const).map(k => (
              <button key={k} onClick={() => setForm(f => ({ ...f, kind: k }))}
                className={`flex-1 rounded-xl py-2 text-sm font-medium border transition ${form.kind === k
                  ? (k === 'asset' ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600' : 'bg-rose-500/15 border-rose-500 text-rose-600')
                  : 'border-border text-muted-foreground'}`}>
                {k === 'asset' ? 'Asset' : 'Liability'}
              </button>
            ))}
          </div>
          <Input placeholder="Name (e.g. Car, Gold at home)" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} />
          <Input type="number" inputMode="decimal" placeholder="Amount" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
          <Button className="w-full rounded-full" disabled={!form.label.trim() || form.amount === ''} onClick={addManualItem}>Add item</Button>
        </DialogContent>
      </Dialog>

      {/* Edit manual item */}
      <Dialog open={!!editItem} onOpenChange={o => !o && setEditItem(null)}>
        <DialogContent className="rounded-3xl max-w-[92vw]">
          <DialogHeader><DialogTitle className="text-base">Edit item</DialogTitle></DialogHeader>
          {editItem && (
            <div className="space-y-3">
              <div className="flex gap-2">
                {(['asset', 'liability'] as const).map(k => (
                  <button key={k} onClick={() => setEditItem(s => s && { ...s, kind: k })}
                    className={`flex-1 rounded-xl py-2 text-sm font-medium border transition ${editItem.kind === k
                      ? (k === 'asset' ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600' : 'bg-rose-500/15 border-rose-500 text-rose-600')
                      : 'border-border text-muted-foreground'}`}>
                    {k === 'asset' ? 'Asset' : 'Liability'}
                  </button>
                ))}
              </div>
              <Input value={editItem.label} onChange={e => setEditItem(s => s && { ...s, label: e.target.value })} />
              <Input type="number" inputMode="decimal" value={editItem.amount} onChange={e => setEditItem(s => s && { ...s, amount: e.target.value })} />
              <Button className="w-full rounded-full" onClick={saveEdit}>Save changes</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
