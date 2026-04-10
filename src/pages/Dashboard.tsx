import { useState } from 'react';
import { useSalaryBudget, useIncoming, useTransactions, useActualByCategory, formatCurrency } from '@/hooks/useBudgetData';
import { Card, CardContent } from '@/components/ui/card';
import { TrendingDown, Wallet, ArrowDownCircle, ArrowUpCircle, AlertTriangle, PiggyBank, Receipt } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import MonthYearSelector from '@/components/MonthYearSelector';

const COLORS = ['hsl(217, 91%, 60%)', 'hsl(152, 60%, 52%)', 'hsl(38, 92%, 50%)', 'hsl(0, 72%, 51%)', 'hsl(280, 60%, 55%)', 'hsl(180, 60%, 50%)'];

const Dashboard = () => {
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const budget = useSalaryBudget(month, year);
  const incoming = useIncoming(month, year);
  const transactions = useTransactions(month, year);
  const actualMap = useActualByCategory(transactions.data);

  const totalPlanned = budget.data?.reduce((s, r) => s + Number(r.planned), 0) || 0;
  const totalActual = Object.values(actualMap).reduce((s, v) => s + v, 0);
  const totalIncoming = incoming.data?.reduce((s, r) => s + Number(r.amount), 0) || 0;
  const totalOutgoing = transactions.data?.reduce((s, t) => s + Number(t.amount), 0) || 0;
  const remaining = totalIncoming - totalOutgoing;
  const totalVariance = budget.data?.reduce((s, r) => s + (Number(r.planned) - (actualMap[r.source] || 0)), 0) || 0;

  const overBudgetCategories = budget.data?.filter(r => (actualMap[r.source] || 0) > Number(r.planned) && Number(r.planned) > 0) || [];

  const categoryData = Object.entries(actualMap).map(([name, value]) => ({ name, value }));
  const barData = budget.data?.map(r => ({
    name: r.source,
    Planned: Number(r.planned),
    Actual: actualMap[r.source] || 0,
  })) || [];

  const stats = [
    { label: 'Total Incoming', value: totalIncoming, icon: ArrowDownCircle, color: 'text-success' },
    { label: 'Total Outgoing', value: totalOutgoing, icon: ArrowUpCircle, color: 'text-destructive' },
    { label: 'Remaining Balance', value: remaining, icon: Wallet, color: remaining >= 0 ? 'text-success' : 'text-destructive' },
    { label: 'Total Planned', value: totalPlanned, icon: PiggyBank, color: 'text-primary' },
    { label: 'Total Spend', value: totalActual, icon: Receipt, color: 'text-accent' },
    { label: 'Budget Remaining', value: totalVariance, icon: TrendingDown, color: totalVariance >= 0 ? 'text-success' : 'text-destructive' },
  ];

  const renderCustomLabel = ({ name, percent, x, y, midAngle }: any) => {
    const RADIAN = Math.PI / 180;
    const radius = 95;
    const cx2 = x + radius * Math.cos(-midAngle * RADIAN) * 0.1;
    const cy2 = y + radius * Math.sin(-midAngle * RADIAN) * 0.1;
    if (percent < 0.05) return null;
    return (
      <text x={cx2} y={cy2} fill="currentColor" textAnchor="middle" dominantBaseline="central" fontSize={11}>
        {name} ({(percent * 100).toFixed(0)}%)
      </text>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <MonthYearSelector month={month} year={year} onMonthChange={setMonth} onYearChange={setYear} />
      </div>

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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {categoryData.length > 0 && (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <p className="text-sm font-semibold mb-3 text-foreground">Expense by Category</p>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={renderCustomLabel} labelLine={false}>
                    {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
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
