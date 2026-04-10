import { useSalaryBudget, useIncoming, useTransactions, useActualByCategory, formatCurrency } from '@/hooks/useBudgetData';
import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Wallet, ArrowDownCircle, ArrowUpCircle, AlertTriangle } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const COLORS = ['hsl(217, 91%, 60%)', 'hsl(152, 60%, 52%)', 'hsl(38, 92%, 50%)', 'hsl(0, 72%, 51%)', 'hsl(280, 60%, 55%)', 'hsl(180, 60%, 50%)'];

const Dashboard = () => {
  const budget = useSalaryBudget();
  const incoming = useIncoming();
  const transactions = useTransactions();
  const actualMap = useActualByCategory(transactions.data);

  const totalPlanned = budget.data?.reduce((s, r) => s + Number(r.planned), 0) || 0;
  const totalActual = Object.values(actualMap).reduce((s, v) => s + v, 0);
  const totalIncoming = incoming.data?.reduce((s, r) => s + Number(r.amount), 0) || 0;
  const totalOutgoing = transactions.data?.reduce((s, t) => s + Number(t.amount), 0) || 0;
  const remaining = totalIncoming - totalOutgoing;
  const budgetRemaining = totalPlanned - totalActual;

  const overBudgetCategories = budget.data?.filter(r => (actualMap[r.source] || 0) > Number(r.planned) && Number(r.planned) > 0) || [];

  // Chart data
  const categoryData = Object.entries(actualMap).map(([name, value]) => ({ name, value }));
  const inOutData = [
    { name: 'Incoming', value: totalIncoming },
    { name: 'Outgoing', value: totalOutgoing },
  ];
  const barData = budget.data?.map(r => ({
    name: r.source,
    Planned: Number(r.planned),
    Actual: actualMap[r.source] || 0,
  })) || [];

  const stats = [
    { label: 'Total Planned', value: totalPlanned, icon: Wallet, color: 'text-primary' },
    { label: 'Total Actual', value: totalActual, icon: TrendingUp, color: 'text-accent' },
    { label: 'Total Incoming', value: totalIncoming, icon: ArrowDownCircle, color: 'text-success' },
    { label: 'Total Outgoing', value: totalOutgoing, icon: ArrowUpCircle, color: 'text-destructive' },
    { label: 'Remaining Balance', value: remaining, icon: Wallet, color: remaining >= 0 ? 'text-success' : 'text-destructive' },
    { label: 'Budget Remaining', value: budgetRemaining, icon: TrendingDown, color: budgetRemaining >= 0 ? 'text-success' : 'text-destructive' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Icon className={`w-4 h-4 ${color}`} />
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
              <p className={`text-lg font-bold ${color}`}>{formatCurrency(value)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Warnings */}
      {overBudgetCategories.length > 0 && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-destructive" />
              <span className="text-sm font-semibold text-destructive">Budget Exceeded</span>
            </div>
            {overBudgetCategories.map(r => (
              <p key={r.id} className="text-sm text-muted-foreground">
                <strong>{r.source}</strong>: {formatCurrency(actualMap[r.source])} / {formatCurrency(Number(r.planned))}
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {categoryData.length > 0 && (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <p className="text-sm font-semibold mb-3 text-foreground">Expense by Category</p>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name }) => name}>
                    {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <p className="text-sm font-semibold mb-3 text-foreground">Incoming vs Outgoing</p>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={inOutData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name }) => name}>
                  <Cell fill="hsl(152, 60%, 52%)" />
                  <Cell fill="hsl(0, 72%, 51%)" />
                </Pie>
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {barData.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <p className="text-sm font-semibold mb-3 text-foreground">Planned vs Actual</p>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={barData}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Legend />
                <Bar dataKey="Planned" fill="hsl(217, 91%, 60%)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Actual" fill="hsl(152, 60%, 52%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Dashboard;
