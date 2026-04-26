import { useState } from 'react';
import { useIncoming } from '@/hooks/useBudgetData';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useMonthYear } from '@/contexts/MonthYearContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, ChevronRight } from 'lucide-react';
import EntryDetailDialog, { type EntryDetailValue } from '@/components/EntryDetailDialog';

const IncomingPage = () => {
  const { month, year, label } = useMonthYear();
  const { data: rows, isLoading, upsert, remove } = useIncoming(month, year);
  const { formatAmount } = useCurrency();
  const [detail, setDetail] = useState<EntryDetailValue | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  const openRow = (row: any) => {
    setActiveId(row.id);
    setDetail({
      id: row.id,
      name: row.source,
      amount: Number(row.amount),
      isFromOthers: row.kind === 'from_others',
      people: row.people || [],
    });
    setDetailOpen(true);
  };

  const openAdd = () => {
    setActiveId(null);
    setDetail({ name: '', amount: 0 });
    setDetailOpen(true);
  };

  const handleSave = (next: EntryDetailValue) => {
    if (next.id) {
      upsert.mutate({ id: next.id, source: next.name, amount: next.amount, people: next.people });
    } else {
      upsert.mutate({ source: next.name, amount: next.amount });
    }
  };

  const handleDelete = () => { if (activeId) remove.mutate(activeId); };

  const total = rows?.reduce((s, r) => s + Number(r.amount), 0) || 0;

  if (isLoading) return <div className="flex justify-center p-8"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-500 to-teal-400 bg-clip-text text-transparent">Incoming</h1>
          <Badge variant="secondary" className="text-[10px] mt-1">{label}</Badge>
        </div>
        <Button size="sm" onClick={openAdd}>
          <Plus className="w-4 h-4 mr-1" /> Add
        </Button>
      </div>

      <Card className="border-0 shadow-sm overflow-hidden bg-gradient-to-br from-card via-card to-emerald-50/30 dark:to-emerald-950/10">
        <CardContent className="p-0 divide-y divide-border">
          {rows?.map(row => (
            <button
              key={row.id}
              onClick={() => openRow(row)}
              className="w-full flex items-center justify-between p-3 hover:bg-emerald-500/5 transition-all duration-200 active:scale-[0.99] text-left"
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground truncate">{row.source}</p>
                {row.kind === 'from_others' && (row as any).people?.length > 0 && (
                  <p className="text-[10px] text-muted-foreground">{(row as any).people.length} {(row as any).people.length === 1 ? 'person' : 'people'}</p>
                )}
              </div>
              <span className="font-semibold text-foreground mr-2">{formatAmount(Number(row.amount))}</span>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </button>
          ))}
          <div className="flex justify-between p-3 bg-emerald-500/5 font-semibold">
            <span className="text-foreground">Total</span>
            <span className="text-foreground">{formatAmount(total)}</span>
          </div>
        </CardContent>
      </Card>

      <EntryDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        kind="incoming"
        value={detail}
        onSave={handleSave}
        onDelete={activeId ? handleDelete : undefined}
      />
    </div>
  );
};

export default IncomingPage;
