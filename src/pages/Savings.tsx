import { useState } from 'react';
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
import { Plus, Trash2, Pencil, PiggyBank, TrendingUp, Zap, Shield } from 'lucide-react';
import DeleteConfirmDialog from '@/components/DeleteConfirmDialog';
import EditDialog from '@/components/EditDialog';

const SAVINGS_CATEGORY_MAP: Record<string, string> = {
  'pf': 'PF', 'provident fund': 'PF', 'epf': 'PF',
  'sip': 'SIP', 'mutual fund': 'Mutual Funds', 'mutual funds': 'Mutual Funds',
  'stocks': 'Stocks', 'stock': 'Stocks', 'shares': 'Stocks',
  'fd': 'FD', 'fixed deposit': 'FD',
  'crypto': 'Crypto', 'bitcoin': 'Crypto',
};

const ALL_SAVINGS_TYPES = [...SAVINGS_TYPES, 'Emergency Fund'];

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

  const resetForm = () => { setForm({ type: 'SIP', name: '', amount_invested: '', notes: '' }); setEditing(null); };
  const openAdd = () => { resetForm(); setAddOpen(true); };
  const openEdit = (s: Savings) => {
    setEditing(s);
    setForm({ type: s.type, name: s.name, amount_invested: String(s.amount_invested), notes: s.notes || '' });
    setEditDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { type: form.type, name: form.name, month, year, amount_invested: Number(form.amount_invested), current_value: 0, notes: form.notes || null };
    if (editing) { update.mutate({ ...payload, id: editing.id, sort_order: editing.sort_order }); }
    else { add.mutate(payload); }
    setAddOpen(false);
    setEditDialogOpen(false);
    resetForm();
  };

  const confirmDelete = () => { if (deleteId) { remove.mutate(deleteId); setDeleteId(null); } };

  const txSavings: { type: string; name: string; amount: number }[] = [];
  if (transactions) {
    const grouped: Record<string, number> = {};
    for (const t of transactions) {
      const key = t.category_name?.toLowerCase();
      const savingsType = SAVINGS_CATEGORY_MAP[key];
      if (savingsType) grouped[savingsType] = (grouped[savingsType] || 0) + Number(t.amount);
    }
    for (const [type, amount] of Object.entries(grouped)) {
      txSavings.push({ type, name: `Auto: ${type} from Transactions`, amount });
    }
  }

  const regularSavings = savings?.filter(s => s.type !== 'Emergency Fund') || [];
  const emergencyFundEntries = savings?.filter(s => s.type === 'Emergency Fund') || [];
  const thisMonthEmergency = emergencyFundEntries.reduce((s, r) => s + Number(r.amount_invested), 0);
  const totalEmergencyAllTime = allSavings?.filter(s => s.type === 'Emergency Fund').reduce((s, r) => s + Number(r.amount_invested), 0) || 0;

  const thisMonthInvested = (regularSavings.reduce((s, r) => s + Number(r.amount_invested), 0)) + txSavings.reduce((s, r) => s + r.amount, 0);

  // Total all time = sum of ALL months' regular savings (excludes Emergency Fund) + this-month auto-detected from transactions
  const allTimeRegular = allSavings?.filter(s => s.type !== 'Emergency Fund').reduce((s, r) => s + Number(r.amount_invested), 0) || 0;
  const totalAllTimeInvested = allTimeRegular + txSavings.reduce((s, r) => s + r.amount, 0);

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
        <Input type="number" value={form.amount_invested} onChange={e => setForm(f => ({ ...f, amount_invested: e.target.value }))} required min="0" step="0.001" />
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
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-500 to-emerald-400 bg-clip-text text-transparent">Savings</h1>
          <Badge variant="secondary" className="text-[10px] mt-1">{label}</Badge>
        </div>
        <Button size="sm" onClick={openAdd}><Plus className="w-4 h-4 mr-1" /> Add</Button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-teal-50/30 dark:to-teal-950/20 transition-all duration-300 hover:shadow-md active:scale-[0.98]">
          <CardContent className="p-3">
            <div className="flex items-center gap-1 mb-1"><PiggyBank className="w-4 h-4 text-teal-500" /><span className="text-xs text-muted-foreground">This Month</span></div>
            <p className="text-sm font-bold text-teal-600">{formatAmount(thisMonthInvested)}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-blue-50/30 dark:to-blue-950/20 transition-all duration-300 hover:shadow-md active:scale-[0.98]">
          <CardContent className="p-3">
            <div className="flex items-center gap-1 mb-1"><TrendingUp className="w-4 h-4 text-blue-500" /><span className="text-xs text-muted-foreground">Total (All Time)</span></div>
            <p className="text-sm font-bold text-blue-600">{formatAmount(totalAllTimeInvested)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Emergency Fund Card */}
      <Card className="border-0 shadow-md bg-gradient-to-br from-indigo-500/10 to-blue-500/10 dark:from-indigo-900/20 dark:to-blue-900/20 transition-all duration-300 hover:shadow-lg">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="w-4 h-4 text-indigo-500" />
            <span className="text-sm font-semibold text-foreground">Emergency Fund</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] text-muted-foreground">This Month</p>
              <p className="text-sm font-bold text-indigo-500">{formatAmount(thisMonthEmergency)}</p>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground">Total (All Time)</p>
              <p className="text-sm font-bold text-indigo-600">{formatAmount(totalEmergencyAllTime)}</p>
            </div>
          </div>
          {emergencyFundEntries.length === 0 && (
            <p className="text-[10px] text-muted-foreground mt-2">Add an entry with type "Emergency Fund" to track your emergency savings.</p>
          )}
        </CardContent>
      </Card>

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

      {/* Add Dialog */}
      <Dialog open={addOpen} onOpenChange={(v) => { setAddOpen(v); if (!v) resetForm(); }}>
        <DialogContent className="max-w-sm rounded-2xl bg-gradient-to-br from-card via-card to-teal-500/5 border-0 shadow-2xl backdrop-blur-xl">
          <DialogHeader><DialogTitle className="text-lg font-bold bg-gradient-to-r from-teal-500 to-emerald-400 bg-clip-text text-transparent">Add Savings</DialogTitle></DialogHeader>
          <SavingsFormContent />
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={(v) => { setEditDialogOpen(v); if (!v) resetForm(); }}>
        <DialogContent className="max-w-sm rounded-2xl bg-gradient-to-br from-card via-card to-teal-500/5 border-0 shadow-2xl backdrop-blur-xl">
          <DialogHeader><DialogTitle className="text-lg font-bold bg-gradient-to-r from-teal-500 to-emerald-400 bg-clip-text text-transparent">Edit Savings</DialogTitle></DialogHeader>
          <SavingsFormContent />
        </DialogContent>
      </Dialog>

      <DeleteConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} onConfirm={confirmDelete} />
    </div>
  );
};

export default SavingsPage;
