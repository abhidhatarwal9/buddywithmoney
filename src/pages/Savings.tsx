import { useState } from 'react';
import { useSavings, SAVINGS_TYPES, type Savings } from '@/hooks/useSavings';
import { useTransactions } from '@/hooks/useBudgetData';
import { useCurrency } from '@/contexts/CurrencyContext';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Trash2, Pencil, PiggyBank, TrendingUp, TrendingDown, Zap } from 'lucide-react';
import MonthYearSelector from '@/components/MonthYearSelector';

// Map transaction categories to savings types
const SAVINGS_CATEGORY_MAP: Record<string, string> = {
  'pf': 'PF', 'provident fund': 'PF', 'epf': 'PF',
  'sip': 'SIP', 'mutual fund': 'Mutual Funds', 'mutual funds': 'Mutual Funds',
  'stocks': 'Stocks', 'stock': 'Stocks', 'shares': 'Stocks',
  'fd': 'FD', 'fixed deposit': 'FD',
  'crypto': 'Crypto', 'bitcoin': 'Crypto',
};

const SavingsPage = () => {
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const { data: savings, isLoading, add, update, remove } = useSavings(month, year);
  const { data: transactions } = useTransactions(month, year);
  const { formatAmount, currency } = useCurrency();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Savings | null>(null);
  const [form, setForm] = useState({ type: 'SIP', name: '', amount_invested: '', current_value: '', notes: '' });

  const resetForm = () => { setForm({ type: 'SIP', name: '', amount_invested: '', current_value: '', notes: '' }); setEditing(null); };
  const openAdd = () => { resetForm(); setOpen(true); };
  const openEdit = (s: Savings) => {
    setEditing(s);
    setForm({ type: s.type, name: s.name, amount_invested: String(s.amount_invested), current_value: String(s.current_value), notes: s.notes || '' });
    setOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { type: form.type, name: form.name, month, year, amount_invested: Number(form.amount_invested), current_value: Number(form.current_value || 0), notes: form.notes || null };
    if (editing) { update.mutate({ ...payload, id: editing.id, sort_order: editing.sort_order }); }
    else { add.mutate(payload); }
    setOpen(false); resetForm();
  };

  // Auto-detected savings from transactions
  const txSavings: { type: string; name: string; amount: number }[] = [];
  if (transactions) {
    const grouped: Record<string, number> = {};
    for (const t of transactions) {
      const key = t.category_name?.toLowerCase();
      const savingsType = SAVINGS_CATEGORY_MAP[key];
      if (savingsType) {
        grouped[savingsType] = (grouped[savingsType] || 0) + Number(t.amount);
      }
    }
    for (const [type, amount] of Object.entries(grouped)) {
      txSavings.push({ type, name: `Auto: ${type} from Transactions`, amount });
    }
  }

  const totalInvested = (savings?.reduce((s, r) => s + Number(r.amount_invested), 0) || 0) + txSavings.reduce((s, r) => s + r.amount, 0);
  const totalValue = savings?.reduce((s, r) => s + Number(r.current_value), 0) || 0;
  const gainLoss = totalValue - (savings?.reduce((s, r) => s + Number(r.amount_invested), 0) || 0);

  if (isLoading) return <div className="flex justify-center p-8"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-500 to-emerald-400 bg-clip-text text-transparent">Savings</h1>
        <div className="flex items-center gap-2">
          <MonthYearSelector month={month} year={year} onMonthChange={setMonth} onYearChange={setYear} />
          <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
            <DialogTrigger asChild>
              <Button size="sm" onClick={openAdd}><Plus className="w-4 h-4 mr-1" /> Add</Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader><DialogTitle>{editing ? 'Edit Savings' : 'Add Savings'}</DialogTitle></DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-foreground">Type</label>
                  <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{SAVINGS_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Name</label>
                  <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. HDFC SIP" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-sm font-medium text-foreground">Invested ({currency.symbol})</label>
                    <Input type="number" value={form.amount_invested} onChange={e => setForm(f => ({ ...f, amount_invested: e.target.value }))} required min="0" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">Current Value ({currency.symbol})</label>
                    <Input type="number" value={form.current_value} onChange={e => setForm(f => ({ ...f, current_value: e.target.value }))} min="0" />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Notes</label>
                  <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                </div>
                <Button type="submit" className="w-full">{editing ? 'Update' : 'Add Savings'}</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-teal-50/30 dark:to-teal-950/20">
          <CardContent className="p-3">
            <div className="flex items-center gap-1 mb-1"><PiggyBank className="w-4 h-4 text-teal-500" /><span className="text-xs text-muted-foreground">Invested</span></div>
            <p className="text-sm font-bold text-teal-600">{formatAmount(totalInvested)}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-blue-50/30 dark:to-blue-950/20">
          <CardContent className="p-3">
            <div className="flex items-center gap-1 mb-1"><TrendingUp className="w-4 h-4 text-blue-500" /><span className="text-xs text-muted-foreground">Value</span></div>
            <p className="text-sm font-bold text-blue-600">{formatAmount(totalValue)}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-emerald-50/30 dark:to-emerald-950/20">
          <CardContent className="p-3">
            <div className="flex items-center gap-1 mb-1">
              {gainLoss >= 0 ? <TrendingUp className="w-4 h-4 text-emerald-500" /> : <TrendingDown className="w-4 h-4 text-destructive" />}
              <span className="text-xs text-muted-foreground">Gain/Loss</span>
            </div>
            <p className={`text-sm font-bold ${gainLoss >= 0 ? 'text-emerald-600' : 'text-destructive'}`}>{formatAmount(gainLoss)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Auto-detected from transactions */}
      {txSavings.length > 0 && (
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-amber-50/30 dark:to-amber-950/10">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-4 h-4 text-amber-500" />
              <span className="text-xs font-semibold text-foreground">Auto-detected from Transactions</span>
            </div>
            {txSavings.map(ts => (
              <div key={ts.type} className="flex justify-between text-sm py-1">
                <span className="text-muted-foreground">{ts.type}</span>
                <span className="font-medium text-foreground">{formatAmount(ts.amount)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card className="border-0 shadow-sm overflow-hidden bg-gradient-to-br from-card via-card to-teal-50/20 dark:to-teal-950/10">
        <CardContent className="p-0">
          {(!savings || savings.length === 0) ? (
            <p className="p-6 text-center text-muted-foreground">No manual savings entries yet. Add one to get started!</p>
          ) : (
            <div className="divide-y divide-border">
              {savings.map(s => (
                <div key={s.id} className="p-3 flex items-center gap-3 hover:bg-muted/30 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.type}{s.notes ? ` · ${s.notes}` : ''}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-foreground text-sm">{formatAmount(Number(s.amount_invested))}</p>
                    {Number(s.current_value) > 0 && (
                      <p className={`text-xs ${Number(s.current_value) >= Number(s.amount_invested) ? 'text-emerald-500' : 'text-destructive'}`}>
                        → {formatAmount(Number(s.current_value))}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => openEdit(s)} className="text-muted-foreground hover:text-foreground"><Pencil className="w-5 h-5" /></button>
                    <button onClick={() => remove.mutate(s.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-5 h-5" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SavingsPage;
