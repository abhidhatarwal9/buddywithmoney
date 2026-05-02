import { useState } from 'react';
import { useSalaryBudget, useTransactions, useActualByCategory } from '@/hooks/useBudgetData';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useMonthYear } from '@/contexts/MonthYearContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Copy, ChevronRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import EntryDetailDialog, { type EntryDetailValue } from '@/components/EntryDetailDialog';

const SalaryBudgetPage = () => {
  const { month, year, label, cycleStart, cycleEnd, useCycle, salaryDate } = useMonthYear();
  const { data: rows, isLoading, upsert, remove } = useSalaryBudget(month, year);
  const { data: transactions } = useTransactions(month, year, useCycle && salaryDate ? cycleStart : undefined, useCycle && salaryDate ? cycleEnd : undefined);
  const actualMap = useActualByCategory(transactions);
  const { formatAmount } = useCurrency();
  const { user } = useAuth();
  const [copying, setCopying] = useState(false);
  const [detail, setDetail] = useState<EntryDetailValue | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  const openRow = (row: any) => {
    setActiveId(row.id);
    setDetail({ id: row.id, name: row.source, amount: Number(row.planned) });
    setDetailOpen(true);
  };
  const openAdd = () => { setActiveId(null); setDetail({ name: '', amount: 0 }); setDetailOpen(true); };

  const handleSave = (next: EntryDetailValue) => {
    // Prevent duplicate category names within current month
    const nameLower = next.name.trim().toLowerCase();
    const dup = (rows || []).some(r => r.id !== next.id && r.source.trim().toLowerCase() === nameLower);
    if (dup) {
      toast.error(`A category named "${next.name}" already exists for this month.`);
      return;
    }
    if (next.id) upsert.mutate({ id: next.id, source: next.name, planned: next.amount });
    else upsert.mutate({ source: next.name, planned: next.amount });
  };
  const handleDelete = () => { if (activeId) remove.mutate(activeId); };

  const copyFromLastMonth = async () => {
    if (!user) return;
    setCopying(true);
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    const { data: prevRows } = await supabase.from('salary_budget').select('*').eq('month', prevMonth).eq('year', prevYear).eq('user_id', user.id);
    if (!prevRows || prevRows.length === 0) {
      toast.error('No budget found for previous month');
      setCopying(false);
      return;
    }
    // Categories only — DO NOT copy planned amounts. Skip names already present.
    const existingNames = new Set((rows || []).map(r => r.source.trim().toLowerCase()));
    const newRows = prevRows
      .filter(r => !existingNames.has(r.source.trim().toLowerCase()))
      .map((r, i) => ({
        user_id: user.id, source: r.source, planned: 0, sort_order: (rows?.length || 0) + i, month, year,
      }));
    if (newRows.length === 0) {
      toast.info('All categories already exist for this month.');
      setCopying(false);
      return;
    }
    const { error } = await supabase.from('salary_budget').insert(newRows);
    if (error) toast.error('Failed to copy categories');
    else { toast.success(`Copied ${newRows.length} categor${newRows.length === 1 ? 'y' : 'ies'} (names only).`); window.location.reload(); }
    setCopying(false);
  };

  const totalPlanned = rows?.reduce((s, r) => s + Number(r.planned), 0) || 0;
  const totalActual = Object.values(actualMap).reduce((s, v) => s + v, 0);

  if (isLoading) return <div className="flex justify-center p-8"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-blue-400 bg-clip-text text-transparent">Monthly Budget</h1>
          <Badge variant="secondary" className="text-[10px] mt-1">{label}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={copyFromLastMonth} disabled={copying} className="gap-1 rounded-xl">
            <Copy className="w-3 h-3" /><span className="text-xs">Copy Last</span>
          </Button>
          <Button size="sm" onClick={openAdd} className="rounded-xl">
            <Plus className="w-4 h-4 mr-1" /> Add
          </Button>
        </div>
      </div>

      {/* Proper table layout */}
      <Card className="border-0 shadow-md overflow-hidden bg-gradient-to-br from-card via-card to-blue-50/30 dark:to-blue-950/10 rounded-2xl">
        <CardContent className="p-0">
          {/* Table header */}
          <div className="grid grid-cols-12 gap-2 px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground bg-primary/5 border-b border-border/60">
            <div className="col-span-5">Category</div>
            <div className="col-span-2 text-right">Budget</div>
            <div className="col-span-2 text-right">Spent</div>
            <div className="col-span-2 text-right">Variance</div>
            <div className="col-span-1 text-right"></div>
          </div>

          <div className="divide-y divide-border/60">
            {rows?.map(row => {
              const actual = actualMap[row.source] || 0;
              const variance = Number(row.planned) - actual;
              return (
                <button
                  key={row.id}
                  onClick={() => openRow(row)}
                  className="w-full grid grid-cols-12 gap-2 px-3 py-3 hover:bg-primary/5 transition-all duration-200 active:scale-[0.99] text-left items-center"
                >
                  <div className="col-span-5 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{row.source}</p>
                  </div>
                  <div className="col-span-2 text-right text-sm font-medium text-foreground">{formatAmount(Number(row.planned))}</div>
                  <div className="col-span-2 text-right text-sm font-medium text-foreground">{formatAmount(actual)}</div>
                  <div className={`col-span-2 text-right text-sm font-semibold ${variance < 0 ? 'text-destructive' : 'text-emerald-500'}`}>{formatAmount(variance)}</div>
                  <div className="col-span-1 flex justify-end"><ChevronRight className="w-4 h-4 text-muted-foreground" /></div>
                </button>
              );
            })}
          </div>

          {/* Totals row */}
          <div className="grid grid-cols-12 gap-2 px-3 py-3 bg-primary/10 border-t border-border/60 text-sm font-bold">
            <div className="col-span-5 text-foreground">Total</div>
            <div className="col-span-2 text-right text-foreground">{formatAmount(totalPlanned)}</div>
            <div className="col-span-2 text-right text-foreground">{formatAmount(totalActual)}</div>
            <div className={`col-span-2 text-right ${totalPlanned - totalActual < 0 ? 'text-destructive' : 'text-emerald-500'}`}>{formatAmount(totalPlanned - totalActual)}</div>
            <div className="col-span-1"></div>
          </div>
        </CardContent>
      </Card>

      <EntryDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        kind="budget"
        value={detail}
        onSave={handleSave}
        onDelete={activeId ? handleDelete : undefined}
      />
    </div>
  );
};

export default SalaryBudgetPage;
