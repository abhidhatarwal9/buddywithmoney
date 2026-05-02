import { useState } from 'react';
import { useTransactions, useSalaryBudget, useOutgoing, useIncoming, type Transaction } from '@/hooks/useBudgetData';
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

const PAYMENT_METHODS = ['Cash', 'Card', 'UPI', 'Bank Transfer'];

const TransactionsPage = () => {
  const { month, year, label, useCycle, salaryDate, cycleStart, cycleEnd } = useMonthYear();
  const { data: transactions, isLoading, add, update, remove } = useTransactions(month, year, useCycle && salaryDate ? cycleStart : undefined, useCycle && salaryDate ? cycleEnd : undefined);
  const { data: categories } = useSalaryBudget(month, year);
  const { data: outgoingRows } = useOutgoing(month, year);
  const { data: incomingRows } = useIncoming(month, year);
  const { formatAmount, currency } = useCurrency();
  const [open, setOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [form, setForm] = useState({
    category_id: '', category_name: '', date: new Date().toISOString().split('T')[0],
    amount: '', payment_method: 'Cash', notes: '', tx_currency: '',
    deduct_from_id: '', deduct_from_name: '',
    to_be_paid_id: '', to_be_paid_name: '',
  });
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterMethod, setFilterMethod] = useState('all');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [filterAmountMin, setFilterAmountMin] = useState('');
  const [filterAmountMax, setFilterAmountMax] = useState('');
  const [filterDeductFrom, setFilterDeductFrom] = useState('all');
  const [filterToBePaid, setFilterToBePaid] = useState('all');
  const [filterSearch, setFilterSearch] = useState('');
  const [filterSort, setFilterSort] = useState('date_desc');
  const [showFilters, setShowFilters] = useState(false);
  const [receiptView, setReceiptView] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);

  const resetForm = () => {
    setForm({
      category_id: '', category_name: '', date: new Date().toISOString().split('T')[0],
      amount: '', payment_method: 'Cash', notes: '', tx_currency: '',
      deduct_from_id: '', deduct_from_name: '', to_be_paid_id: '', to_be_paid_name: '',
    });
    setEditingTx(null);
  };
  const openAdd = () => { resetForm(); setOpen(true); };
  const openEdit = (tx: Transaction) => {
    setEditingTx(tx);
    setForm({
      category_id: tx.category_id || '', category_name: tx.category_name, date: tx.date,
      amount: String(tx.amount), payment_method: tx.payment_method, notes: tx.notes || '', tx_currency: '',
      deduct_from_id: tx.deduct_from_id || '', deduct_from_name: tx.deduct_from_name || '',
      to_be_paid_id: tx.to_be_paid_id || '', to_be_paid_name: tx.to_be_paid_name || '',
    });
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(Number(form.amount).toFixed(3));
    const payload: any = {
      category_id: form.category_id || null, category_name: form.category_name,
      date: form.date, amount, payment_method: form.payment_method, notes: form.notes || null,
      deduct_from_id: form.deduct_from_id || null, deduct_from_name: form.deduct_from_name || null,
      to_be_paid_id: form.to_be_paid_id || null, to_be_paid_name: form.to_be_paid_name || null,
    };
    if (editingTx) update.mutate({ ...payload, id: editingTx.id });
    else add.mutate(payload);
    setOpen(false);
    resetForm();
  };

  const handleCategoryChange = (catId: string) => {
    const cat = categories?.find(c => c.id === catId);
    setForm(f => ({ ...f, category_id: catId, category_name: cat?.source || '' }));
  };
  const handleDeductFrom = (id: string) => {
    if (id === 'none') { setForm(f => ({ ...f, deduct_from_id: '', deduct_from_name: '' })); return; }
    const r = incomingRows?.find(x => x.id === id);
    setForm(f => ({ ...f, deduct_from_id: id, deduct_from_name: r?.source || '' }));
  };
  const handleToBePaid = (id: string) => {
    if (id === 'none') { setForm(f => ({ ...f, to_be_paid_id: '', to_be_paid_name: '' })); return; }
    const r = outgoingRows?.find(x => x.id === id);
    setForm(f => ({ ...f, to_be_paid_id: id, to_be_paid_name: r?.category || '' }));
  };

  const handleReceiptSave = async (data: any) => {
    add.mutate(data);
  };

  const confirmDelete = () => { if (deleteId) { remove.mutate(deleteId); setDeleteId(null); } };

  let filtered = transactions || [];
  if (filterCategory !== 'all') filtered = filtered.filter(t => t.category_name === filterCategory);
  if (filterMethod !== 'all') filtered = filtered.filter(t => t.payment_method === filterMethod);
  if (filterDateFrom) filtered = filtered.filter(t => t.date >= filterDateFrom);
  if (filterDateTo) filtered = filtered.filter(t => t.date <= filterDateTo);
  if (filterAmountMin) filtered = filtered.filter(t => Number(t.amount) >= Number(filterAmountMin));
  if (filterAmountMax) filtered = filtered.filter(t => Number(t.amount) <= Number(filterAmountMax));
  if (filterDeductFrom !== 'all') filtered = filtered.filter(t => (t.deduct_from_id || '') === filterDeductFrom);
  if (filterToBePaid !== 'all') filtered = filtered.filter(t => (t.to_be_paid_id || '') === filterToBePaid);
  if (filterSearch) {
    const q = filterSearch.toLowerCase();
    filtered = filtered.filter(t =>
      t.category_name.toLowerCase().includes(q) ||
      (t.notes || '').toLowerCase().includes(q) ||
      (t.payment_method || '').toLowerCase().includes(q));
  }
  filtered = [...filtered].sort((a, b) => {
    if (filterSort === 'date_asc') return a.date.localeCompare(b.date);
    if (filterSort === 'date_desc') return b.date.localeCompare(a.date);
    if (filterSort === 'amount_asc') return Number(a.amount) - Number(b.amount);
    if (filterSort === 'amount_desc') return Number(b.amount) - Number(a.amount);
    return 0;
  });

  const total = filtered.reduce((s, t) => s + Number(t.amount), 0);
  const txCurrencySymbol = form.tx_currency ? CURRENCIES.find(c => c.code === form.tx_currency)?.symbol || currency.symbol : currency.symbol;

  const clearFilters = () => {
    setFilterCategory('all'); setFilterMethod('all'); setFilterDateFrom(''); setFilterDateTo('');
    setFilterAmountMin(''); setFilterAmountMax(''); setFilterDeductFrom('all'); setFilterToBePaid('all');
    setFilterSearch(''); setFilterSort('date_desc');
  };
  const hasFilters = filterCategory !== 'all' || filterMethod !== 'all' || filterDateFrom || filterDateTo
    || filterAmountMin || filterAmountMax || filterDeductFrom !== 'all' || filterToBePaid !== 'all'
    || filterSearch || filterSort !== 'date_desc';

  if (isLoading) return <div className="flex justify-center p-8"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-violet-500 to-purple-400 bg-clip-text text-transparent">Transactions</h1>
          <Badge variant="secondary" className="text-[10px] mt-1">{label}</Badge>
        </div>
        <button onClick={() => setShowFilters(!showFilters)} className="text-muted-foreground hover:text-foreground transition-all active:scale-90 p-1.5 rounded-full hover:bg-muted/50" title="Filters">
          <Filter className="w-3.5 h-3.5" />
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
            <Input placeholder="Search…" value={filterSearch} onChange={e => setFilterSearch(e.target.value)} className="h-8 text-xs" />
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
                <label className="text-xs text-muted-foreground">Payment Method</label>
                <Select value={filterMethod} onValueChange={setFilterMethod}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    {PAYMENT_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Deducted From</label>
                <Select value={filterDeductFrom} onValueChange={setFilterDeductFrom}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    {incomingRows?.map(r => <SelectItem key={r.id} value={r.id}>{r.source}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">To Be Paid</label>
                <Select value={filterToBePaid} onValueChange={setFilterToBePaid}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    {outgoingRows?.map(r => <SelectItem key={r.id} value={r.id}>{r.category}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Date From</label>
                <Input type="date" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)} className="h-8 text-xs" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Date To</label>
                <Input type="date" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)} className="h-8 text-xs" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Min Amount</label>
                <Input type="number" value={filterAmountMin} onChange={e => setFilterAmountMin(e.target.value)} className="h-8 text-xs" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Max Amount</label>
                <Input type="number" value={filterAmountMax} onChange={e => setFilterAmountMax(e.target.value)} className="h-8 text-xs" />
              </div>
              <div className="col-span-2">
                <label className="text-xs text-muted-foreground">Sort</label>
                <Select value={filterSort} onValueChange={setFilterSort}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date_desc">Date (newest first)</SelectItem>
                    <SelectItem value="date_asc">Date (oldest first)</SelectItem>
                    <SelectItem value="amount_desc">Amount (high → low)</SelectItem>
                    <SelectItem value="amount_asc">Amount (low → high)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {hasFilters && (
              <Button variant="ghost" size="sm" className="text-xs w-full" onClick={clearFilters}>Clear Filters</Button>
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
                  {tx.receipt_image_url && (
                    <button onClick={e => { e.stopPropagation(); setReceiptView(tx.receipt_image_url!); }} className="shrink-0">
                      <Receipt className="w-4 h-4 text-primary" />
                    </button>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{tx.category_name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {tx.date} · {tx.payment_method}
                      {tx.deduct_from_name ? ` · from ${tx.deduct_from_name}` : ''}
                      {tx.to_be_paid_name ? ` · → ${tx.to_be_paid_name}` : ''}
                    </p>
                  </div>
                  <p className="font-semibold text-foreground whitespace-nowrap">{formatAmount(Number(Number(tx.amount).toFixed(3)))}</p>
                  <div className="flex gap-1.5 shrink-0">
                    <button onClick={e => { e.stopPropagation(); openEdit(tx); }} className="text-muted-foreground hover:text-foreground transition-all active:scale-90 p-1"><Pencil className="w-3.5 h-3.5" /></button>
                    <button onClick={e => { e.stopPropagation(); setDeleteId(tx.id); }} className="text-muted-foreground hover:text-destructive transition-all active:scale-90 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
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

      {/* Add/Edit Dialog — compact, fits in one screen on mobile */}
      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
        <DialogContent
          className="max-w-md w-[95vw] max-h-[88svh] overflow-y-auto rounded-2xl bg-gradient-to-br from-card via-card to-violet-500/5 border-0 shadow-2xl backdrop-blur-xl top-2 translate-y-0 sm:top-1/2 sm:-translate-y-1/2 p-4"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          <DialogHeader className="mb-2">
            <DialogTitle className="text-base font-bold bg-gradient-to-r from-violet-500 to-purple-400 bg-clip-text text-transparent">
              {editingTx ? 'Edit Transaction' : 'Add Transaction'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-2">
            {/* Row 1: Category + Date */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-medium text-muted-foreground">Category</label>
                <Select value={form.category_id} onValueChange={handleCategoryChange}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{categories?.map(c => <SelectItem key={c.id} value={c.id}>{c.source}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-[11px] font-medium text-muted-foreground">Date</label>
                <Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required className="h-9 text-xs" />
              </div>
            </div>
            {/* Row 2: Amount + Currency */}
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="text-[11px] font-medium text-muted-foreground">Amount ({txCurrencySymbol})</label>
                <Input type="number" inputMode="decimal" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required min="0" step="0.001" className="h-9 text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-medium text-muted-foreground">Currency</label>
                <Select value={form.tx_currency || currency.code} onValueChange={v => setForm(f => ({ ...f, tx_currency: v }))}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{CURRENCIES.map(c => <SelectItem key={c.code} value={c.code}>{c.symbol} {c.code}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            {/* Row 3: Payment + Deduct From */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-medium text-muted-foreground">Payment Method</label>
                <Select value={form.payment_method} onValueChange={v => setForm(f => ({ ...f, payment_method: v }))}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{PAYMENT_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-[11px] font-medium text-muted-foreground">Deduct From</label>
                <Select value={form.deduct_from_id || 'none'} onValueChange={handleDeductFrom}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Optional" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— None —</SelectItem>
                    {incomingRows?.map(r => <SelectItem key={r.id} value={r.id}>{r.source}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {/* Row 4: To Be Paid + Notes */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-medium text-muted-foreground">To Be Paid (optional)</label>
                <Select value={form.to_be_paid_id || 'none'} onValueChange={handleToBePaid}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Optional" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— None —</SelectItem>
                    {outgoingRows?.map(r => <SelectItem key={r.id} value={r.id}>{r.category}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-[11px] font-medium text-muted-foreground">Notes</label>
                <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} className="h-9 text-xs" placeholder="Optional" />
              </div>
            </div>
            <Button type="submit" className="w-full h-10 mt-2 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 transition-all duration-300 active:scale-95">
              {editingTx ? 'Update Transaction' : 'Add Transaction'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <ReceiptScanner open={scanOpen} onOpenChange={setScanOpen} categories={categories || []} incomingRows={incomingRows || []} outgoingRows={outgoingRows || []} onSave={handleReceiptSave} />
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
