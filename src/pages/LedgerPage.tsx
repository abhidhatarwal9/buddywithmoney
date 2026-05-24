import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useMonthYear } from '@/contexts/MonthYearContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Plus, Trash2, Pencil, Save, X, CheckCircle2, Circle } from 'lucide-react';
import { isEmiLedger, PROTECTED_IN, PROTECTED_OUT } from '@/hooks/useCustomLedgers';
import { toast } from 'sonner';

const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

type Side = 'in' | 'out';

export default function LedgerPage({ side }: { side: Side }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { formatAmount, currency } = useCurrency();
  const { month, year, label, useCycle, salaryDate, cycleStart, cycleEnd } = useMonthYear();
  const qc = useQueryClient();

  const winStart = useCycle && salaryDate ? cycleStart : new Date(year, month - 1, 1);
  const winEnd = useCycle && salaryDate ? cycleEnd : new Date(month === 12 ? year + 1 : year, month === 12 ? 0 : month, 1);

  const ledgerQ = useQuery({
    queryKey: ['custom_ledger_one', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('custom_ledgers' as any).select('*').eq('id', id!).maybeSingle();
      if (error) throw error;
      return data as any;
    },
    enabled: !!id,
  });

  const ledgerName = (ledgerQ.data as any)?.name || 'Ledger';
  const recurring = isEmiLedger(ledgerName);
  const protectedNames = side === 'in' ? PROTECTED_IN : PROTECTED_OUT;
  const isProtected = protectedNames.some(p => p.toLowerCase() === ledgerName.toLowerCase());

  const startStr = fmt(winStart);
  const endStr = fmt(winEnd);

  const entriesQ = useQuery({
    queryKey: ['custom_ledger_entries', user?.id, id, recurring ? 'all' : startStr, recurring ? 'all' : endStr],
    queryFn: async () => {
      let q = supabase.from('ledger_entries' as any).select('*').eq('custom_ledger_id', id!).order('date', { ascending: false });
      if (!recurring) q = q.gte('date', startStr).lt('date', endStr);
      const { data, error } = await q;
      if (error) throw error;
      return data as any[];
    },
    enabled: !!user && !!id,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['custom_ledger_entries'] });
    qc.invalidateQueries({ queryKey: ['custom_ledger_totals'] });
    qc.invalidateQueries({ queryKey: ['emi_total'] });
  };

  const add = useMutation({
    mutationFn: async (row: any) => {
      const { error } = await supabase.from('ledger_entries' as any).insert({
        user_id: user!.id, ledger_type: side === 'in' ? 'lended' : 'borrowed',
        custom_ledger_id: id, person_name: row.person_name,
        amount: row.amount, date: row.date, notes: row.notes ?? null,
      } as any);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: async ({ id: rid, ...rest }: any) => {
      const { error } = await supabase.from('ledger_entries' as any).update(rest).eq('id', rid);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: async (rid: string) => {
      const { error } = await supabase.from('ledger_entries' as any).delete().eq('id', rid);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const renameLedger = useMutation({
    mutationFn: async (name: string) => {
      const { error } = await supabase.from('custom_ledgers' as any).update({ name } as any).eq('id', id!);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['custom_ledger_one'] });
      qc.invalidateQueries({ queryKey: ['custom_ledgers'] });
      toast.success('Ledger renamed');
    },
  });
  const deleteLedger = useMutation({
    mutationFn: async () => {
      await supabase.from('ledger_entries' as any).delete().eq('custom_ledger_id', id!);
      const { error } = await supabase.from('custom_ledgers' as any).delete().eq('id', id!);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['custom_ledgers'] });
      toast.success('Ledger deleted');
      navigate(side === 'in' ? '/incoming' : '/outgoing');
    },
  });

  const defaultDate = (() => {
    const today = new Date();
    if (today >= winStart && today < winEnd) return today.toISOString().split('T')[0];
    return winStart.toISOString().split('T')[0];
  })();

  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ person_name: '', amount: '', date: defaultDate, notes: '' });
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  useEffect(() => { setForm(f => ({ ...f, date: defaultDate })); /* eslint-disable-next-line */ }, [id]);
  useEffect(() => { setNameDraft(ledgerName); }, [ledgerName]);

  const reset = () => { setEditingId(null); setAdding(false); setForm({ person_name: '', amount: '', date: defaultDate, notes: '' }); };
  const save = () => {
    const payload = { person_name: form.person_name.trim(), amount: Number(form.amount), date: form.date, notes: form.notes || null };
    if (!payload.person_name || !payload.amount) return;
    if (editingId) update.mutate({ id: editingId, ...payload });
    else add.mutate(payload);
    reset();
  };
  const startEdit = (e: any) => {
    setEditingId(e.id); setAdding(true);
    setForm({ person_name: e.person_name, amount: String(e.amount), date: e.date, notes: e.notes || '' });
  };

  const isIn = side === 'in';
  const grad = isIn ? 'from-emerald-500 to-teal-400' : 'from-rose-500 to-orange-400';
  const back = side === 'in' ? '/incoming' : '/outgoing';
  const total = (entriesQ.data || []).reduce((s, e) => s + (e.is_settled ? 0 : Number(e.amount)), 0);

  const onHeaderClick = () => {
    if (isProtected) return; // can't rename/delete protected
    setRenaming(true);
  };

  const personLabel = recurring ? 'EMI name (e.g. ICICI Card EMI)' : 'Source / Person name';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button onClick={() => navigate(back)} className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground active:scale-95 px-2 py-1 rounded-lg">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button onClick={onHeaderClick} className="text-right min-w-0 group">
          <h1 className={`text-xl font-bold bg-gradient-to-r ${grad} bg-clip-text text-transparent truncate group-hover:opacity-80`}>{ledgerName}</h1>
          <p className="text-[11px] text-muted-foreground">{recurring ? 'Recurring · all months' : label}{!isProtected && ' · tap to edit'}</p>
        </button>
      </div>

      {renaming && (
        <Card className="border-0 shadow-md rounded-2xl animate-fade-in">
          <CardContent className="p-3 space-y-2">
            <Input value={nameDraft} onChange={e => setNameDraft(e.target.value)} placeholder="Ledger name" className="h-10 rounded-lg" />
            <div className="flex gap-2">
              <Button onClick={() => { if (nameDraft.trim() && nameDraft.trim() !== ledgerName) renameLedger.mutate(nameDraft.trim()); setRenaming(false); }} className="flex-1 rounded-lg gap-2"><Save className="w-4 h-4" /> Save</Button>
              <Button variant="outline" onClick={() => { setRenaming(false); setNameDraft(ledgerName); }} className="rounded-lg"><X className="w-4 h-4" /></Button>
              <Button variant="destructive" onClick={() => { if (confirm('Delete this ledger and all its entries?')) deleteLedger.mutate(); }} className="rounded-lg gap-1"><Trash2 className="w-4 h-4" /> Delete</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-0 shadow-md rounded-2xl">
        <CardContent className="p-3 space-y-3">
          {!adding && (
            <Button onClick={() => setAdding(true)} className="w-full rounded-xl gap-2 active:scale-95">
              <Plus className="w-4 h-4" /> Add Entry
            </Button>
          )}
          {adding && (
            <div className="rounded-2xl bg-muted/40 p-3 space-y-2 animate-fade-in">
              <Input placeholder={personLabel} value={form.person_name} onChange={e => setForm(f => ({ ...f, person_name: e.target.value }))} className="h-10 rounded-lg" />
              <div className="grid grid-cols-2 gap-2">
                <Input type="number" step="0.001" placeholder={`Amount (${currency.symbol})`} value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} className="h-10 rounded-lg" />
                <Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} className="h-10 rounded-lg" />
              </div>
              <Input placeholder={recurring ? 'Bank / card / tenure (optional)' : 'Notes (optional)'} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} className="h-10 rounded-lg" />
              <div className="flex gap-2">
                <Button onClick={save} className="flex-1 rounded-lg gap-2"><Save className="w-4 h-4" /> {editingId ? 'Update' : 'Save'}</Button>
                <Button variant="outline" onClick={reset} className="rounded-lg"><X className="w-4 h-4" /></Button>
              </div>
            </div>
          )}

          <div className="rounded-2xl bg-background overflow-hidden border border-border/40">
            {(entriesQ.data || []).length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-6">No entries{recurring ? '' : ' this month'} yet.</p>
            )}
            <div className="divide-y divide-border/50">
              {(entriesQ.data || []).map(e => (
                <div key={e.id} className={`flex items-center gap-2 px-3 py-3 ${e.is_settled ? 'opacity-50 line-through' : ''}`}>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{e.person_name}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{e.date}{e.notes ? ` · ${e.notes}` : ''}</p>
                  </div>
                  <div className={`text-sm font-bold shrink-0 ${isIn ? 'text-emerald-600' : 'text-rose-600'}`}>{formatAmount(Number(e.amount))}</div>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={() => update.mutate({ id: e.id, is_settled: !e.is_settled })} className="text-muted-foreground hover:text-emerald-600 p-1.5">
                      {e.is_settled ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                    </button>
                    <button onClick={() => startEdit(e)} className="text-muted-foreground hover:text-foreground p-1.5"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => { if (confirm('Delete this entry?')) remove.mutate(e.id); }} className="text-muted-foreground hover:text-destructive p-1.5"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between px-3 py-3 bg-muted/30 border-t border-border/60 text-sm font-bold">
              <span className="text-foreground">Total{recurring ? ' (per month)' : ''}</span>
              <span className={isIn ? 'text-emerald-600' : 'text-rose-600'}>{formatAmount(total)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
