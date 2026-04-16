import { useState } from 'react';
import { useIncoming } from '@/hooks/useBudgetData';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useMonthYear } from '@/contexts/MonthYearContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Pencil } from 'lucide-react';
import DeleteConfirmDialog from '@/components/DeleteConfirmDialog';
import EditDialog from '@/components/EditDialog';

const IncomingPage = () => {
  const { month, year, label } = useMonthYear();
  const { data: rows, isLoading, upsert, remove } = useIncoming(month, year);
  const { formatAmount } = useCurrency();
  const [editId, setEditId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Record<string, string>>({});
  const [editCurrentValues, setEditCurrentValues] = useState<Record<string, string>>({});
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const startEdit = (id: string, source: string, amount: number) => {
    setEditId(id);
    setEditValues({ source, amount: String(amount) });
    setEditCurrentValues({ source, amount: formatAmount(amount) });
  };

  const saveEdit = (values: Record<string, string>) => {
    if (editId) { upsert.mutate({ id: editId, source: values.source, amount: Number(values.amount) }); setEditId(null); }
  };

  const handleAdd = (values: Record<string, string>) => {
    upsert.mutate({ source: values.source, amount: Number(values.amount) });
  };

  const confirmDelete = () => { if (deleteId) { remove.mutate(deleteId); setDeleteId(null); } };

  const total = rows?.reduce((s, r) => s + Number(r.amount), 0) || 0;

  if (isLoading) return <div className="flex justify-center p-8"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-500 to-teal-400 bg-clip-text text-transparent">Incoming</h1>
          <Badge variant="secondary" className="text-[10px] mt-1">{label}</Badge>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="w-4 h-4 mr-1" /> Add
        </Button>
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
              {rows?.map(row => (
                <tr key={row.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="p-3 font-medium text-foreground">{row.source}</td>
                  <td className="p-3 text-right text-foreground">{formatAmount(Number(row.amount))}</td>
                  <td className="p-2 flex gap-2">
                    <button onClick={() => startEdit(row.id, row.source, Number(row.amount))} className="text-muted-foreground hover:text-foreground active:scale-90 transition-all"><Pencil className="w-5 h-5" /></button>
                    <button onClick={() => setDeleteId(row.id)} className="text-muted-foreground hover:text-destructive active:scale-90 transition-all"><Trash2 className="w-5 h-5" /></button>
                  </td>
                </tr>
              ))}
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

      <EditDialog
        open={!!editId}
        onOpenChange={() => setEditId(null)}
        title="Edit Income Source"
        fields={[
          { key: 'source', label: 'Source Name' },
          { key: 'amount', label: 'Amount', type: 'number' },
        ]}
        values={editValues}
        currentValues={editCurrentValues}
        onSave={saveEdit}
      />

      <EditDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Add Income Source"
        fields={[
          { key: 'source', label: 'Source Name', placeholder: 'e.g. Salary, Freelance' },
          { key: 'amount', label: 'Amount', type: 'number', placeholder: '0' },
        ]}
        values={{ source: '', amount: '' }}
        onSave={handleAdd}
      />

      <DeleteConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} onConfirm={confirmDelete} />
    </div>
  );
};

export default IncomingPage;
