import { useState } from 'react';
import { useSalaryBudget, useTransactions, useActualByCategory } from '@/hooks/useBudgetData';
import { useCurrency } from '@/contexts/CurrencyContext';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, Trash2, Check, X, Pencil } from 'lucide-react';
import MonthYearSelector from '@/components/MonthYearSelector';

const SalaryBudgetPage = () => {
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const { data: rows, isLoading, upsert, remove } = useSalaryBudget(month, year);
  const { data: transactions } = useTransactions(month, year);
  const actualMap = useActualByCategory(transactions);
  const { formatAmount } = useCurrency();
  const [editId, setEditId] = useState<string | null>(null);
  const [editSource, setEditSource] = useState('');
  const [editPlanned, setEditPlanned] = useState('');

  const startEdit = (id: string, source: string, planned: number) => { setEditId(id); setEditSource(source); setEditPlanned(String(planned)); };
  const saveEdit = () => { if (editId) { upsert.mutate({ id: editId, source: editSource, planned: Number(editPlanned) }); setEditId(null); } };

  const totalPlanned = rows?.reduce((s, r) => s + Number(r.planned), 0) || 0;
  const totalActual = Object.values(actualMap).reduce((s, v) => s + v, 0);

  if (isLoading) return <div className="flex justify-center p-8"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-blue-400 bg-clip-text text-transparent">Salary Budget</h1>
        <div className="flex items-center gap-2">
          <MonthYearSelector month={month} year={year} onMonthChange={setMonth} onYearChange={setYear} />
          <Button size="sm" onClick={() => upsert.mutate({ source: 'New Category', planned: 0 })}>
            <Plus className="w-4 h-4 mr-1" /> Add
          </Button>
        </div>
      </div>

      <Card className="border-0 shadow-sm overflow-hidden bg-gradient-to-br from-card via-card to-blue-50/30 dark:to-blue-950/10">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-primary/5">
                  <th className="text-left p-3 font-medium text-muted-foreground">Source</th>
                  <th className="text-right p-3 font-medium text-muted-foreground">Planned</th>
                  <th className="text-right p-3 font-medium text-muted-foreground">Actual</th>
                  <th className="text-right p-3 font-medium text-muted-foreground">Variance</th>
                  <th className="p-3 w-24"></th>
                </tr>
              </thead>
              <tbody>
                {rows?.map(row => {
                  const actual = actualMap[row.source] || 0;
                  const variance = Number(row.planned) - actual;
                  const isEditing = editId === row.id;
                  return (
                    <tr key={row.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                      {isEditing ? (
                        <>
                          <td className="p-2"><Input value={editSource} onChange={e => setEditSource(e.target.value)} className="h-8" /></td>
                          <td className="p-2"><Input type="number" value={editPlanned} onChange={e => setEditPlanned(e.target.value)} className="h-8 text-right" /></td>
                          <td className="p-3 text-right text-muted-foreground">{formatAmount(actual)}</td>
                          <td className="p-3 text-right">{formatAmount(Number(editPlanned) - actual)}</td>
                          <td className="p-2 flex gap-2">
                            <button onClick={saveEdit} className="text-emerald-500"><Check className="w-5 h-5" /></button>
                            <button onClick={() => setEditId(null)} className="text-muted-foreground"><X className="w-5 h-5" /></button>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="p-3 font-medium text-foreground">{row.source}</td>
                          <td className="p-3 text-right text-foreground">{formatAmount(Number(row.planned))}</td>
                          <td className="p-3 text-right text-muted-foreground">{formatAmount(actual)}</td>
                          <td className={`p-3 text-right font-medium ${variance < 0 ? 'text-destructive' : 'text-emerald-500'}`}>{formatAmount(variance)}</td>
                          <td className="p-2 flex gap-2">
                            <button onClick={() => startEdit(row.id, row.source, Number(row.planned))} className="text-muted-foreground hover:text-foreground"><Pencil className="w-5 h-5" /></button>
                            <button onClick={() => remove.mutate(row.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-5 h-5" /></button>
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-primary/5 font-semibold">
                  <td className="p-3 text-foreground">Total</td>
                  <td className="p-3 text-right text-foreground">{formatAmount(totalPlanned)}</td>
                  <td className="p-3 text-right text-muted-foreground">{formatAmount(totalActual)}</td>
                  <td className={`p-3 text-right ${totalPlanned - totalActual < 0 ? 'text-destructive' : 'text-emerald-500'}`}>{formatAmount(totalPlanned - totalActual)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SalaryBudgetPage;
