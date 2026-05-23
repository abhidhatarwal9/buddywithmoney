import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSavings, useAllSavings, SAVINGS_TYPES, type Savings } from '@/hooks/useSavings';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useMonthYear } from '@/contexts/MonthYearContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PiggyBank, TrendingUp, Plus, ChevronRight } from 'lucide-react';
import EmergencyFundCard from '@/components/EmergencyFundCard';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function SavingsPage() {
  const nav = useNavigate();
  const { month, year, label } = useMonthYear();
  const { data: monthSavings, add } = useSavings(month, year);
  const { data: allSavings } = useAllSavings();
  const { formatAmount, currency } = useCurrency();

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ type: 'SIP', name: '', amount_invested: '', notes: '' });

  const thisMonthTotal = (monthSavings || [])
    .filter(s => s.type !== 'Emergency Fund')
    .reduce((s, r) => s + Number(r.amount_invested), 0);
  const allTimeTotal = (allSavings || [])
    .filter(s => s.type !== 'Emergency Fund')
    .reduce((s, r) => s + Number(r.amount_invested), 0);

  // Group all savings by month (excluding emergency)
  const byMonth = useMemo(() => {
    const map: Record<string, { year: number; month: number; total: number }> = {};
    (allSavings || []).filter(s => s.type !== 'Emergency Fund').forEach(s => {
      const k = `${s.year}-${String(s.month).padStart(2, '0')}`;
      if (!map[k]) map[k] = { year: s.year, month: s.month, total: 0 };
      map[k].total += Number(s.amount_invested);
    });
    return Object.entries(map).map(([k, v]) => ({ k, ...v })).sort((a, b) => (b.year - a.year) || (b.month - a.month));
  }, [allSavings]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    add.mutate({
      type: form.type, name: form.name, month, year,
      amount_invested: Number(form.amount_invested), current_value: 0, notes: form.notes || null,
    });
    setAddOpen(false);
    setForm({ type: 'SIP', name: '', amount_invested: '', notes: '' });
  };

  return (
    <div className="space-y-4 animate-float-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-500 to-emerald-400 bg-clip-text text-transparent">Savings</h1>
          <Badge variant="secondary" className="text-[10px] mt-1">{label}</Badge>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)} className="rounded-xl"><Plus className="w-4 h-4 mr-1" /> Add</Button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => nav('/savings/this-month')}
          className="rounded-2xl bg-gradient-to-br from-card to-teal-500/10 border border-border/40 p-4 text-left active:scale-95 transition">
          <div className="flex items-center gap-1.5 mb-1"><PiggyBank className="w-4 h-4 text-teal-500" /><span className="text-[11px] text-muted-foreground">This Month Saved</span></div>
          <p className="text-lg font-bold text-teal-600 truncate">{formatAmount(thisMonthTotal)}</p>
        </button>
        <button onClick={() => nav('/savings/all-time')}
          className="rounded-2xl bg-gradient-to-br from-card to-blue-500/10 border border-border/40 p-4 text-left active:scale-95 transition">
          <div className="flex items-center gap-1.5 mb-1"><TrendingUp className="w-4 h-4 text-blue-500" /><span className="text-[11px] text-muted-foreground">All Time Saved</span></div>
          <p className="text-lg font-bold text-blue-600 truncate">{formatAmount(allTimeTotal)}</p>
        </button>
      </div>

      <EmergencyFundCard month={month} year={year} />

      <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-violet-500/5 rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          <div className="px-4 py-3 border-b border-border/40">
            <h2 className="text-sm font-bold text-foreground">Past Months Savings</h2>
          </div>
          {byMonth.length === 0 ? (
            <p className="p-6 text-center text-muted-foreground text-sm">No savings yet.</p>
          ) : (
            <div className="divide-y divide-border/40">
              {byMonth.map(m => (
                <div key={m.k} className={`flex items-center justify-between px-4 py-3 ${m.year === year && m.month === month ? 'bg-primary/5' : ''}`}>
                  <span className="text-sm text-foreground">{MONTHS[m.month - 1]} {m.year}</span>
                  <span className="text-sm font-semibold text-foreground">{formatAmount(m.total)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between px-4 py-3 bg-violet-500/10 font-bold">
                <span className="text-sm text-foreground">Grand Total</span>
                <span className="text-sm text-violet-600">{formatAmount(allTimeTotal)}</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-sm w-[95vw] rounded-3xl">
          <DialogHeader><DialogTitle>Add Savings</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-3">
            <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{SAVINGS_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
            <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="Name (e.g. HDFC SIP)" />
            <Input type="number" step="0.001" min="0" required value={form.amount_invested} onChange={e => setForm(f => ({ ...f, amount_invested: e.target.value }))} placeholder={`Amount (${currency.symbol})`} />
            <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Notes" />
            <Button type="submit" className="w-full">Add</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
