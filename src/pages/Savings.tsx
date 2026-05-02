import { useState, useMemo } from 'react';
import { useSavings, SAVINGS_TYPES, type Savings, useAllSavings } from '@/hooks/useSavings';
import { useTransactions } from '@/hooks/useBudgetData';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useMonthYear } from '@/contexts/MonthYearContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Pencil, PiggyBank, TrendingUp, Zap, Shield, History, ShieldPlus } from 'lucide-react';
import DeleteConfirmDialog from '@/components/DeleteConfirmDialog';

const SAVINGS_CATEGORY_MAP: Record<string, string> = {
  'pf': 'PF', 'provident fund': 'PF', 'epf': 'PF',
  'sip': 'SIP', 'mutual fund': 'Mutual Funds', 'mutual funds': 'Mutual Funds',
  'stocks': 'Stocks', 'stock': 'Stocks', 'shares': 'Stocks',
  'fd': 'FD', 'fixed deposit': 'FD',
  'crypto': 'Crypto', 'bitcoin': 'Crypto',
};

const ALL_SAVINGS_TYPES = [...SAVINGS_TYPES, 'Emergency Fund'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const SavingsPage = () => {
  const { month, year, label } = useMonthYear();
  const { data: savings, isLoading, add, update, remove } = useSavings(month, year);
  const { data: allSavings } = useAllSavings();
  const { data: transactions } = useTransactions(month, year);
  const { formatAmount, currency } = useCurrency();
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Savings | null>(null);
  const [form, setForm] = useState({ type: 'SIP', name: '', amount_invested: '', notes: '' });
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  const reset = () => { setForm({ type: 'SIP', name: '', amount_invested: '', notes: '' }); setEditing(null); };
  const openAdd = () => { reset(); setAddOpen(true); };
  const openAddEmergency = () => { reset(); setForm(f => ({ ...f, type: 'Emergency Fund', name: 'Emergency Fund' })); setAddOpen(true); };
  const openEdit = (s: Savings) => {
    setEditing(s);
    setForm({ type: s.type, name: s.name, amount_invested: String(s.amount_invested), notes: s.notes || '' });
    setEditDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { type: form.type, name: form.name, month, year, amount_invested: Number(form.amount_invested), current_value: 0, notes: form.notes || null };
    if (editing) update.mutate({ ...payload, id: editing.id, sort_order: editing.sort_order });
    else add.mutate(payload);
    setAddOpen(false); setEditDialogOpen(false); reset();
  };
  const confirmDelete = () => { if (deleteId) { remove.mutate(deleteId); setDeleteId(null); } };

  // Auto-detected from transactions in current bucket
  const txSavings = useMemo(() => {
    const grouped: Record<string, number> = {};
    if (transactions) {
      for (const t of transactions) {
        const key = t.category_name?.toLowerCase();
        const st = SAVINGS_CATEGORY_MAP[key];
        if (st) grouped[st] = (grouped[st] || 0) + Number(t.amount);
      }
    }
    return Object.entries(grouped).map(([type, amount]) => ({ type, amount }));
  }, [transactions]);

  const regularSavings = (savings || []).filter(s => s.type !== 'Emergency Fund');
  const emergencyFundEntries = (savings || []).filter(s => s.type === 'Emergency Fund');
  const thisMonthEmergency = emergencyFundEntries.reduce((s, r) => s + Number(r.amount_invested), 0);
  const totalEmergencyAllTime = (allSavings || []).filter(s => s.type === 'Emergency Fund').reduce((s, r) => s + Number(r.amount_invested), 0);

  // CURRENT MONTH = regular savings entered + auto-detected
  const thisMonthInvested = regularSavings.reduce((s, r) => s + Number(r.amount_invested), 0) + txSavings.reduce((s, r) => s + r.amount, 0);

  // Cumulative: this month + all earlier months (regular only)
  const cumulativeUpToThisMonth = useMemo(() => {
    if (!allSavings) return thisMonthInvested;
    const earlier = allSavings.filter(s =>
      s.type !== 'Emergency Fund' &&
      (s.year < year || (s.year === year && s.month < month))
    ).reduce((sum, r) => sum + Number(r.amount_invested), 0);
    return earlier + thisMonthInvested;
  }, [allSavings, year, month, thisMonthInvested]);

  // ALL TIME
  const allTimeRegular = (allSavings || []).filter(s => s.type !== 'Emergency Fund').reduce((s, r) => s + Number(r.amount_invested), 0);
  const totalAllTimeInvested = allTimeRegular + txSavings.reduce((s, r) => s + r.amount, 0);

  // Monthly history table
  const history = useMemo(() => {
    if (!allSavings) return [] as { key: string; year: number; month: number; total: number }[];
    const byMonth: Record<string, { year: number; month: number; total: number }> = {};
    for (const s of allSavings) {
      if (s.type === 'Emergency Fund') continue;
      const k = `${s.year}-${String(s.month).padStart(2, '0')}`;
      if (!byMonth[k]) byMonth[k] = { year: s.year, month: s.month, total: 0 };
      byMonth[k].total += Number(s.amount_invested);
    }
    return Object.entries(byMonth)
      .map(([key, v]) => ({ key, ...v }))
      .sort((a, b) => (a.year - b.year) || (a.month - b.month));
  }, [allSavings]);

  const grandHistoryTotal = history.reduce((s, r) => s + r.total, 0);

  if (isLoading) return <div className="flex justify-center p-8"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  const SavingsFormContent = () => (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="text-sm font-medium text-foreground">Type</label>
        <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{ALL_SAVINGS_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div>
        <label className="text-sm font-medium text-foreground">Name</label>
        <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. HDFC SIP" />
      </div>
      <div>
        <label className="text-sm font-medium text-foreground">Amount Invested ({currency.symbol})</label>
        <Input type="number" inputMode="decimal" value={form.amount_invested} onChange={e => setForm(f => ({ ...f, amount_invested: e.target.value }))} required min="0" step="0.001" />
      </div>
      <div>
        <label className="text-sm font-medium text-foreground">Notes</label>
        <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
      </div>
      <Button type="submit" className="w-full bg-gradient-to-r from-primary to-blue-500 hover:from-primary/90 hover:to-blue-500/90 transition-all duration-300 active:scale-95">
        {editing ? 'Update' : 'Add Savings'}
      </Button>
    </form>
  );

  return (
    <div className="space-y-4 animate-float-up">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-500 to-emerald-400 bg-clip-text text-transparent">Savings</h1>
          <Badge variant="secondary" className="text-[10px] mt-1">{label}</Badge>
        </div>
        <Button size="sm" onClick={openAdd} className="rounded-xl"><Plus className="w-4 h-4 mr-1" /> Add</Button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-teal-50/30 dark:to-teal-950/20 rounded-2xl">
          <CardContent className="p-3">
            <div className="flex items-center gap-1 mb-1"><PiggyBank className="w-4 h-4 text-teal-500" /><span className="text-[10px] text-muted-foreground">This Month</span></div>
            <p className="text-sm font-bold text-teal-600">{formatAmount(thisMonthInvested)}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-violet-50/30 dark:to-violet-950/20 rounded-2xl">
          <CardContent className="p-3">
            <div className="flex items-center gap-1 mb-1"><History className="w-4 h-4 text-violet-500" /><span className="text-[10px] text-muted-foreground">Cumulative</span></div>
            <p className="text-sm font-bold text-violet-600">{formatAmount(cumulativeUpToThisMonth)}</p>
            <p className="text-[9px] text-muted-foreground">incl. previous months</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-blue-50/30 dark:to-blue-950/20 rounded-2xl">
          <CardContent className="p-3">
            <div className="flex items-center gap-1 mb-1"><TrendingUp className="w-4 h-4 text-blue-500" /><span className="text-[10px] text-muted-foreground">All Time</span></div>
            <p className="text-sm font-bold text-blue-600">{formatAmount(totalAllTimeInvested)}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-md bg-gradient-to-br from-indigo-500/10 to-blue-500/10 dark:from-indigo-900/20 dark:to-blue-900/20 rounded-2xl">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-2"><Shield className="w-4 h-4 text-indigo-500" /><span className="text-sm font-semibold text-foreground">Emergency Fund</span></div>
          <div className="grid grid-cols-2 gap-3">
            <div><p className="text-[10px] text-muted-foreground">This Month</p><p className="text-sm font-bold text-indigo-500">{formatAmount(thisMonthEmergency)}</p></div>
            <div><p className="text-[10px] text-muted-foreground">Total (All Time)</p><p className="text-sm font-bold text-indigo-600">{formatAmount(totalEmergencyAllTime)}</p></div>
          </div>
          <Button
            size="sm"
            onClick={openAddEmergency}
            className="mt-3 w-full rounded-xl gap-2 bg-gradient-to-r from-indigo-500 to-blue-500 hover:from-indigo-600 hover:to-blue-600 text-white shadow-md transition-all duration-300 active:scale-95"
          >
            <ShieldPlus className="w-4 h-4" /> Add to Emergency Fund
          </Button>
          {emergencyFundEntries.length === 0 && (
            <p className="text-[10px] text-muted-foreground mt-2 text-center">No emergency-fund entries yet — add one above.</p>
          )}
        </CardContent>
      </Card>

      {txSavings.length > 0 && (
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-amber-50/30 dark:to-amber-950/10 rounded-2xl">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-2"><Zap className="w-4 h-4 text-amber-500" /><span className="text-xs font-semibold text-foreground">Auto-detected from Transactions</span></div>
            {txSavings.map(ts => (
              <div key={ts.type} className="flex justify-between text-sm py-1">
                <span className="text-muted-foreground">{ts.type}</span>
                <span className="font-medium text-foreground">{formatAmount(ts.amount)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Monthly history table */}
      {history.length > 0 && (
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card via-card to-violet-50/20 dark:to-violet-950/10 rounded-2xl overflow-hidden">
          <CardContent className="p-0">
            <div className="px-3 py-2.5 flex items-center gap-2 border-b border-border/60 bg-violet-500/5">
              <History className="w-4 h-4 text-violet-500" />
              <span className="text-sm font-semibold text-foreground">Savings History (per month)</span>
            </div>
            <div className="grid grid-cols-12 gap-2 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50">
              <div className="col-span-7">Month</div>
              <div className="col-span-5 text-right">Total Saved</div>
            </div>
            <div className="divide-y divide-border/50 max-h-64 overflow-y-auto scrollbar-thin">
              {history.map(h => (
                <div key={h.key} className={`grid grid-cols-12 gap-2 px-3 py-2 text-sm ${h.year === year && h.month === month ? 'bg-primary/5 font-semibold' : ''}`}>
                  <div className="col-span-7 text-foreground">{MONTH_NAMES[h.month - 1]} {h.year}</div>
                  <div className="col-span-5 text-right font-medium text-foreground">{formatAmount(h.total)}</div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-12 gap-2 px-3 py-2.5 bg-violet-500/10 border-t border-border/60 text-sm font-bold">
              <div className="col-span-7 text-foreground">Grand Total</div>
              <div className="col-span-5 text-right text-violet-600">{formatAmount(grandHistoryTotal)}</div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-0 shadow-sm overflow-hidden bg-gradient-to-br from-card via-card to-teal-50/20 dark:to-teal-950/10 rounded-2xl">
        <CardContent className="p-0">
          {(!savings || savings.length === 0) ? (
            <p className="p-6 text-center text-muted-foreground">No savings entries yet. Add one to get started!</p>
          ) : (
            <div className="divide-y divide-border">
              {savings.map(s => (
                <div key={s.id} className="p-3 flex items-center gap-3 hover:bg-muted/30 transition-all duration-200">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.type}{s.notes ? ` · ${s.notes}` : ''}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-foreground text-sm">{formatAmount(Number(s.amount_invested))}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => openEdit(s)} className="text-muted-foreground hover:text-foreground active:scale-90 transition-all"><Pencil className="w-5 h-5" /></button>
                    <button onClick={() => setDeleteId(s.id)} className="text-muted-foreground hover:text-destructive active:scale-90 transition-all"><Trash2 className="w-5 h-5" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={addOpen} onOpenChange={(v) => { setAddOpen(v); if (!v) reset(); }}>
        <DialogContent
          className="max-w-sm w-[95vw] max-h-[85svh] overflow-y-auto rounded-3xl bg-gradient-to-br from-card via-card to-teal-500/5 border-0 shadow-2xl backdrop-blur-xl top-4 translate-y-0 sm:top-1/2 sm:-translate-y-1/2"
          style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
        >
          <DialogHeader><DialogTitle className="text-lg font-bold bg-gradient-to-r from-teal-500 to-emerald-400 bg-clip-text text-transparent">Add Savings</DialogTitle></DialogHeader>
          <SavingsFormContent />
        </DialogContent>
      </Dialog>

      <Dialog open={editDialogOpen} onOpenChange={(v) => { setEditDialogOpen(v); if (!v) reset(); }}>
        <DialogContent
          className="max-w-sm w-[95vw] max-h-[85svh] overflow-y-auto rounded-3xl bg-gradient-to-br from-card via-card to-teal-500/5 border-0 shadow-2xl backdrop-blur-xl top-4 translate-y-0 sm:top-1/2 sm:-translate-y-1/2"
          style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
        >
          <DialogHeader><DialogTitle className="text-lg font-bold bg-gradient-to-r from-teal-500 to-emerald-400 bg-clip-text text-transparent">Edit Savings</DialogTitle></DialogHeader>
          <SavingsFormContent />
        </DialogContent>
      </Dialog>

      <DeleteConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} onConfirm={confirmDelete} />
    </div>
  );
};

export default SavingsPage;
