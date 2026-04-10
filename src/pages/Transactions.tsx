import { useState } from 'react';
import { useTransactions, useSalaryBudget, formatCurrency, type Transaction } from '@/hooks/useBudgetData';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Trash2, Pencil, Filter } from 'lucide-react';

const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Bank Transfer'];

const TransactionsPage = () => {
  const { data: transactions, isLoading, add, update, remove } = useTransactions();
  const { data: categories } = useSalaryBudget();
  const [open, setOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [form, setForm] = useState({ category_id: '', category_name: '', date: new Date().toISOString().split('T')[0], amount: '', payment_method: 'Cash', notes: '' });
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterMethod, setFilterMethod] = useState('all');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const resetForm = () => {
    setForm({ category_id: '', category_name: '', date: new Date().toISOString().split('T')[0], amount: '', payment_method: 'Cash', notes: '' });
    setEditingTx(null);
  };

  const openAdd = () => { resetForm(); setOpen(true); };
  const openEdit = (tx: Transaction) => {
    setEditingTx(tx);
    setForm({
      category_id: tx.category_id || '',
      category_name: tx.category_name,
      date: tx.date,
      amount: String(tx.amount),
      payment_method: tx.payment_method,
      notes: tx.notes || '',
    });
    setOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      category_id: form.category_id || null,
      category_name: form.category_name,
      date: form.date,
      amount: Number(form.amount),
      payment_method: form.payment_method,
      notes: form.notes || null,
    };

    if (editingTx) {
      update.mutate({ ...payload, id: editingTx.id });
    } else {
      add.mutate(payload);
    }
    setOpen(false);
    resetForm();
  };

  const handleCategoryChange = (catId: string) => {
    const cat = categories?.find(c => c.id === catId);
    setForm(f => ({ ...f, category_id: catId, category_name: cat?.source || '' }));
  };

  // Filtering
  let filtered = transactions || [];
  if (filterCategory !== 'all') filtered = filtered.filter(t => t.category_name === filterCategory);
  if (filterMethod !== 'all') filtered = filtered.filter(t => t.payment_method === filterMethod);
  if (filterDateFrom) filtered = filtered.filter(t => t.date >= filterDateFrom);
  if (filterDateTo) filtered = filtered.filter(t => t.date <= filterDateTo);

  const total = filtered.reduce((s, t) => s + Number(t.amount), 0);

  if (isLoading) return <div className="flex justify-center p-8"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Transactions</h1>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setShowFilters(!showFilters)}>
            <Filter className="w-4 h-4" />
          </Button>
          <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
            <DialogTrigger asChild>
              <Button size="sm" onClick={openAdd}><Plus className="w-4 h-4 mr-1" /> Add</Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>{editingTx ? 'Edit Transaction' : 'Add Transaction'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-foreground">Category</label>
                  <Select value={form.category_id} onValueChange={handleCategoryChange}>
                    <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                    <SelectContent>
                      {categories?.map(c => <SelectItem key={c.id} value={c.id}>{c.source}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Date</label>
                  <Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Amount (₹)</label>
                  <Input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required min="0" step="0.01" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Payment Method</label>
                  <Select value={form.payment_method} onValueChange={v => setForm(f => ({ ...f, payment_method: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {PAYMENT_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Notes (optional)</label>
                  <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                </div>
                <Button type="submit" className="w-full">{editingTx ? 'Update' : 'Add Transaction'}</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label className="text-xs text-muted-foreground">Category</label>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  {categories?.map(c => <SelectItem key={c.id} value={c.source}>{c.source}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Method</label>
              <Select value={filterMethod} onValueChange={setFilterMethod}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  {PAYMENT_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">From</label>
              <Input type="date" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)} className="h-8 text-xs" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">To</label>
              <Input type="date" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)} className="h-8 text-xs" />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Transaction list */}
      <Card className="border-0 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <p className="p-6 text-center text-muted-foreground">No transactions yet. Add one to get started!</p>
          ) : (
            <div className="divide-y divide-border">
              {filtered.map(tx => (
                <div key={tx.id} className="p-3 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{tx.category_name}</p>
                    <p className="text-xs text-muted-foreground">{tx.date} · {tx.payment_method}{tx.notes ? ` · ${tx.notes}` : ''}</p>
                  </div>
                  <p className="font-semibold text-foreground whitespace-nowrap">{formatCurrency(Number(tx.amount))}</p>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={() => openEdit(tx)} className="text-muted-foreground hover:text-foreground"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => remove.mutate(tx.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {filtered.length > 0 && (
        <div className="text-right text-sm font-semibold text-foreground">
          Total: {formatCurrency(total)}
        </div>
      )}
    </div>
  );
};

export default TransactionsPage;
