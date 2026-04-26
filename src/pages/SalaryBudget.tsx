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
  const { month, year, label } = useMonthYear();
  const { data: rows, isLoading, upsert, remove } = useSalaryBudget(month, year);
  const { data: transactions } = useTransactions(month, year);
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
    const newRows = prevRows.map((r, i) => ({
      user_id: user.id, source: r.source, planned: r.planned, sort_order: i, month, year,
    }));
    const { error } = await supabase.from('salary_budget').insert(newRows);
    if (error) toast.error('Failed to copy budget');
    else { toast.success('Budget copied from last month!'); window.location.reload(); }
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
          <Button size="sm" variant="outline" onClick={copyFromLastMonth} disabled={copying} className="gap-1">
            <Copy className="w-3 h-3" /><span className="text-xs">Copy Last</span>
          </Button>
          <Button size="sm" onClick={openAdd}>
            <Plus className="w-4 h-4 mr-1" /> Add
          </Button>
        </div>
      </div>

      <Card className="border-0 shadow-sm overflow-hidden bg-gradient-to-br from-card via-card to-blue-50/30 dark:to-blue-950/10">
        <CardContent className="p-0 divide-y divide-border">
          {rows?.map(row => {
            const actual = actualMap[row.source] || 0;
            const variance = Number(row.planned) - actual;
            return (
              <button
                key={row.id}
                onClick={() => openRow(row)}
                className="w-full p-3 hover:bg-primary/5 transition-all duration-200 active:scale-[0.99] text-left"
              >
                <div className="flex items-center justify-between">
                  <p className="font-medium text-foreground flex-1 truncate">{row.source}</p>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="grid grid-cols-3 gap-2 mt-1 text-xs">
                  <div><span className="text-muted-foreground">Budget</span><p className="font-semibold text-foreground">{formatAmount(Number(row.planned))}</p></div>
                  <div><span className="text-muted-foreground">Spent</span><p className="font-semibold text-foreground">{formatAmount(actual)}</p></div>
                  <div><span className="text-muted-foreground">Variance</span><p className={`font-semibold ${variance < 0 ? 'text-destructive' : 'text-emerald-500'}`}>{formatAmount(variance)}</p></div>
                </div>
              </button>
            );
          })}
          <div className="grid grid-cols-3 gap-2 p-3 bg-primary/5 font-semibold text-xs">
            <div><span className="text-muted-foreground">Total Budget</span><p className="text-foreground">{formatAmount(totalPlanned)}</p></div>
            <div><span className="text-muted-foreground">Total Spent</span><p className="text-foreground">{formatAmount(totalActual)}</p></div>
            <div><span className="text-muted-foreground">Variance</span><p className={`${totalPlanned - totalActual < 0 ? 'text-destructive' : 'text-emerald-500'}`}>{formatAmount(totalPlanned - totalActual)}</p></div>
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
