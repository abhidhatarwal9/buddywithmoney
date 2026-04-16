import { useState } from 'react';
import { useTransactions, useSalaryBudget, useOutgoing, type Transaction } from '@/hooks/useBudgetData';
import { useCurrency, CURRENCIES } from '@/contexts/CurrencyContext';
import { useMonthYear } from '@/contexts/MonthYearContext';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Pencil, Filter, Camera, Receipt } from 'lucide-react';
import ReceiptScanner from '@/components/ReceiptScanner';
import DeleteConfirmDialog from '@/components/DeleteConfirmDialog';
import TransactionDetailDialog from '@/components/TransactionDetailDialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';

const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Bank Transfer'];

const TransactionsPage = () => {
  const { month, year, label } = useMonthYear();
  const { data: transactions, isLoading, add, update, remove } = useTransactions(month, year);
  const { data: categories } = useSalaryBudget(month, year);
  const { data: outgoingRows } = useOutgoing(month, year);
  const { formatAmount, currency } = useCurrency();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [form, setForm] = useState({ category_id: '', category_name: '', date: new Date().toISOString().split('T')[0], amount: '', payment_method: 'Cash', notes: '', tx_currency: '' });
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterMethod, setFilterMethod] = useState('all');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [receiptView, setReceiptView] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);

  const outgoingPaymentMethods = outgoingRows?.map(r => r.category) || [];
  const allPaymentMethods = [...new Set([...PAYMENT_METHODS, ...outgoingPaymentMethods])];

  const resetForm = () => { setForm({ category_id: '', category_name: '', date: new Date().toISOString().split('T')[0], amount: '', payment_method: 'Cash', notes: '', tx_currency: '' }); setEditingTx(null); };
  const openAdd = () => { resetForm(); setOpen(true); };
  const openEdit = (tx: Transaction) => {
    setEditingTx(tx);
    setForm({ category_id: tx.category_id || '', category_name: tx.category_name, date: tx.date, amount: String(tx.amount), payment_method: tx.payment_method, notes: tx.notes || '', tx_currency: '' });
    setOpen(true);
  };

  // Auto-add to outgoing if payment method matches an outgoing category
  const autoAddToOutgoing = async (paymentMethod: string, amount: number) => {
    if (!user || !outgoingRows) return;
    const matchingOutgoing = outgoingRows.find(r => r.category === paymentMethod);
    if (matchingOutgoing) {
      const newAmount = Number(matchingOutgoing.amount) + amount;
      await supabase.from('outgoing').update({ amount: newAmount }).eq('id', matchingOutgoing.id);
      queryClient.invalidateQueries({ queryKey: ['outgoing'] });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(Number(form.amount).toFixed(3));
    const payload = { category_id: form.category_id || null, category_name: form.category_name, date: form.date, amount, payment_method: form.payment_method, notes: form.notes || null };

    if (editingTx) {
      update.mutate({ ...payload, id: editingTx.id });
    } else {
      add.mutate(payload);
      // Auto-add to outgoing
      await autoAddToOutgoing(form.payment_method, amount);
    }
    setOpen(false);
    resetForm();
  };

  const handleCategoryChange = (catId: string) => {
    const cat = categories?.find(c => c.id === catId);
    setForm(f => ({ ...f, category_id: catId, category_name: cat?.source || '' }));
  };

  const handleReceiptSave = async (data: any) => {
    add.mutate(data);
    if (data.payment_method) {
      await autoAddToOutgoing(data.payment_method, Number(data.amount));
    }
  };

  const confirmDelete = () => { if (deleteId) { remove.mutate(deleteId); setDeleteId(null); } };

  let filtered = transactions || [];
  if (filterCategory !== 'all') filtered = filtered.filter(t => t.category_name === filterCategory);
  if (filterMethod !== 'all') filtered = filtered.filter(t => t.payment_method === filterMethod);
  if (filterDateFrom) filtered = filtered.filter(t => t.date >= filterDateFrom);
  if (filterDateTo) filtered = filtered.filter(t => t.date <= filterDateTo);

  const total = filtered.reduce((s, t) => s + Number(t.amount), 0);
  const txCurrencySymbol = form.tx_currency ? CURRENCIES.find(c => c.code === form.tx_currency)?.symbol || currency.symbol : currency.symbol;

  if (isLoading) return <div className="flex justify-center p-8"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-violet-500 to-purple-400 bg-clip-text text-transparent">Transactions</h1>
          <Badge variant="secondary" className="text-[10px] mt-1">{label}</Badge>
        </div>
        <button onClick={() => setShowFilters(!showFilters)} className="text-muted-foreground hover:text-foreground transition-all active:scale-90">
          <Filter className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button onClick={openAdd} className="h-16 flex-col gap-1.5 bg-gradient-to-br from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white rounded-2xl shadow-lg transition-all duration-300 active:scale-95">
          <Plus className="w-6 h-6" />
          <span className="text-xs font-semibold">Add Transaction</span>
        </Button>
        <Button onClick={() => setScanOpen(true)} className="h-16 flex-col gap-1.5 bg-gradient-to-br from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white rounded-2xl shadow-lg transition-all duration-300 active:scale-95">
          <Camera className="w-6 h-6" />
          <span className="text-xs font-semibold">Scan Receipt</span>
        </Button>
      </div>

      {showFilters && (
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-violet-50/20 dark:to-violet-950/10">
          <CardContent className="p-3 space-y-2">
            <div className="grid grid-cols-2 gap-2">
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
                    {allPaymentMethods.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-muted-foreground">Date From</label>
                <Input type="date" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)} className="h-8 text-xs" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Date To</label>
                <Input type="date" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)} className="h-8 text-xs" />
              </div>
            </div>
            {(filterCategory !== 'all' || filterMethod !== 'all' || filterDateFrom || filterDateTo) && (
              <Button variant="ghost" size="sm" className="text-xs w-full" onClick={() => { setFilterCategory('all'); setFilterMethod('all'); setFilterDateFrom(''); setFilterDateTo(''); }}>
                Clear Filters
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <Card className="border-0 shadow-sm overflow-hidden bg-gradient-to-br from-card via-card to-violet-50/20 dark:to-violet-950/10">
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <p className="p-6 text-center text-muted-foreground">No transactions yet. Add one or scan a receipt!</p>
          ) : (
            <div className="divide-y divide-border">
              {filtered.map(tx => (
                <div key={tx.id} className="p-3 flex items-center gap-3 hover:bg-muted/30 transition-all duration-200 cursor-pointer active:bg-muted/50" onClick={() => setDetailTx(tx)}>
                  {'receipt_image_url' in tx && (tx as any).receipt_image_url && (
                    <button onClick={e => { e.stopPropagation(); setReceiptView((tx as any).receipt_image_url); }} className="shrink-0">
                      <Receipt className="w-4 h-4 text-primary" />
                    </button>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{tx.category_name}</p>
                    <p className="text-xs text-muted-foreground">{tx.date} · {tx.payment_method}{tx.notes ? ` · ${tx.notes}` : ''}</p>
                  </div>
                  <p className="font-semibold text-foreground whitespace-nowrap">{formatAmount(Number(Number(tx.amount).toFixed(3)))}</p>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={e => { e.stopPropagation(); openEdit(tx); }} className="text-muted-foreground hover:text-foreground transition-all active:scale-90"><Pencil className="w-5 h-5" /></button>
                    <button onClick={e => { e.stopPropagation(); setDeleteId(tx.id); }} className="text-muted-foreground hover:text-destructive transition-all active:scale-90"><Trash2 className="w-5 h-5" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {filtered.length > 0 && (
        <div className="text-right text-sm font-semibold text-foreground">Total: {formatAmount(total)}</div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
        <DialogContent className="max-w-md rounded-2xl bg-gradient-to-br from-card via-card to-violet-500/5 border-0 shadow-2xl backdrop-blur-xl">
          <DialogHeader><DialogTitle className="text-lg font-bold bg-gradient-to-r from-violet-500 to-purple-400 bg-clip-text text-transparent">{editingTx ? 'Edit Transaction' : 'Add Transaction'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="text-sm font-medium text-foreground">Category</label>
              <Select value={form.category_id} onValueChange={handleCategoryChange}>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>{categories?.map(c => <SelectItem key={c.id} value={c.id}>{c.source}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><label className="text-sm font-medium text-foreground">Date</label>
              <Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="text-sm font-medium text-foreground">Amount ({txCurrencySymbol})</label>
                <Input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required min="0" step="0.001" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Currency</label>
                <Select value={form.tx_currency || currency.code} onValueChange={v => setForm(f => ({ ...f, tx_currency: v }))}>
                  <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                  <SelectContent>{CURRENCIES.map(c => <SelectItem key={c.code} value={c.code}>{c.symbol} {c.code}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div><label className="text-sm font-medium text-foreground">Payment Method</label>
              <Select value={form.payment_method} onValueChange={v => setForm(f => ({ ...f, payment_method: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{allPaymentMethods.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><label className="text-sm font-medium text-foreground">Notes (optional)</label>
              <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <Button type="submit" className="w-full bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 transition-all duration-300 active:scale-95">
              {editingTx ? 'Update' : 'Add Transaction'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <ReceiptScanner open={scanOpen} onOpenChange={setScanOpen} categories={categories || []} onSave={handleReceiptSave} />
      <DeleteConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} onConfirm={confirmDelete} />
      <TransactionDetailDialog transaction={detailTx} open={!!detailTx} onOpenChange={() => setDetailTx(null)} />

      <Dialog open={!!receiptView} onOpenChange={() => setReceiptView(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Receipt</DialogTitle></DialogHeader>
          {receiptView && <img src={receiptView} alt="Receipt" className="w-full rounded-lg" />}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TransactionsPage;
