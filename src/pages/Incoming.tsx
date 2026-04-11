import { useState } from 'react';
import { useIncoming } from '@/hooks/useBudgetData';
import { useCurrency } from '@/contexts/CurrencyContext';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, Trash2, Check, X, Pencil } from 'lucide-react';
import MonthYearSelector from '@/components/MonthYearSelector';

const IncomingPage = () => {
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const { data: rows, isLoading, upsert, remove } = useIncoming(month, year);
  const { formatAmount } = useCurrency();
  const [editId, setEditId] = useState<string | null>(null);
  const [editSource, setEditSource] = useState('');
  const [editAmount, setEditAmount] = useState('');

  const startEdit = (id: string, source: string, amount: number) => { setEditId(id); setEditSource(source); setEditAmount(String(amount)); };
  const saveEdit = () => { if (editId) { upsert.mutate({ id: editId, source: editSource, amount: Number(editAmount) }); setEditId(null); } };

  const total = rows?.reduce((s, r) => s + Number(r.amount), 0) || 0;

  if (isLoading) return <div className="flex justify-center p-8"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-500 to-teal-400 bg-clip-text text-transparent">Incoming</h1>
        <div className="flex items-center gap-2">
          <MonthYearSelector month={month} year={year} onMonthChange={setMonth} onYearChange={setYear} />
          <Button size="sm" onClick={() => upsert.mutate({ source: 'New Source', amount: 0 })}>
            <Plus className="w-4 h-4 mr-1" /> Add
          </Button>
        </div>
      </div>

      <Card className="border-0 shadow-sm overflow-hidden bg-gradient-to-br from-card via-card to-emerald-50/30 dark:to-emerald-950/10">
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-emerald-500/5">
                <th className="text-left p-3 font-medium text-muted-foreground">Source</th>
                <th className="text-right p-3 font-medium text-muted-foreground">Amount</th>
                <th className="p-3 w-24"></th>
              </tr>
            </thead>
            <tbody>
              {rows?.map(row => {
                const isEditing = editId === row.id;
                return (
                  <tr key={row.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                    {isEditing ? (
                      <>
                        <td className="p-2"><Input value={editSource} onChange={e => setEditSource(e.target.value)} className="h-8" /></td>
                        <td className="p-2"><Input type="number" value={editAmount} onChange={e => setEditAmount(e.target.value)} className="h-8 text-right" /></td>
                        <td className="p-2 flex gap-2">
                          <button onClick={saveEdit} className="text-emerald-500"><Check className="w-5 h-5" /></button>
                          <button onClick={() => setEditId(null)} className="text-muted-foreground"><X className="w-5 h-5" /></button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="p-3 font-medium text-foreground">{row.source}</td>
                        <td className="p-3 text-right text-foreground">{formatAmount(Number(row.amount))}</td>
                        <td className="p-2 flex gap-2">
                          <button onClick={() => startEdit(row.id, row.source, Number(row.amount))} className="text-muted-foreground hover:text-foreground"><Pencil className="w-5 h-5" /></button>
                          <button onClick={() => remove.mutate(row.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-5 h-5" /></button>
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-emerald-500/5 font-semibold">
                <td className="p-3 text-foreground">Total</td>
                <td className="p-3 text-right text-foreground">{formatAmount(total)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </CardContent>
      </Card>
    </div>
  );
};

export default IncomingPage;
