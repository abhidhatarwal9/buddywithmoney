import { useState } from 'react';
import { useSalaryBudget, useIncoming, useOutgoing, useTransactions, useActualByCategory } from '@/hooks/useBudgetData';
import { useSavings } from '@/hooks/useSavings';
import { useCurrency } from '@/contexts/CurrencyContext';
import { Card, CardContent } from '@/components/ui/card';
import { TrendingDown, Wallet, ArrowDownCircle, ArrowUpCircle, AlertTriangle, PiggyBank, Receipt, TrendingUp, Activity } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import MonthYearSelector from '@/components/MonthYearSelector';

const COLORS = ['hsl(217, 91%, 60%)', 'hsl(152, 60%, 52%)', 'hsl(38, 92%, 50%)', 'hsl(0, 72%, 51%)', 'hsl(280, 60%, 55%)', 'hsl(180, 60%, 50%)'];
const SAVINGS_COLORS = ['hsl(217, 91%, 60%)', 'hsl(152, 60%, 52%)', 'hsl(38, 92%, 50%)', 'hsl(280, 60%, 55%)', 'hsl(0, 72%, 51%)', 'hsl(180, 60%, 50%)', 'hsl(330, 60%, 55%)'];

// Map transaction category names to savings types
const SAVINGS_CATEGORY_MAP: Record<string, string> = {
  'pf': 'PF', 'provident fund': 'PF', 'epf': 'PF',
  'sip': 'SIP', 'mutual fund': 'Mutual Funds', 'mutual funds': 'Mutual Funds',
  'stocks': 'Stocks', 'stock': 'Stocks', 'shares': 'Stocks',
  'fd': 'FD', 'fixed deposit': 'FD',
  'crypto': 'Crypto', 'bitcoin': 'Crypto',
};

function detectSavingsFromTransactions(transactions: any[] | undefined): Record<string, number> {
  const map: Record<string, number> = {};
  if (!transactions) return map;
  for (const t of transactions) {
    const key = t.category_name?.toLowerCase();
    const savingsType = SAVINGS_CATEGORY_MAP[key];
    if (savingsType) {
      map[savingsType] = (map[savingsType] || 0) + Number(t.amount);
    }
  }
  return map;
}

const Dashboard = () => {
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const { formatAmount } = useCurrency();
  const budget = useSalaryBudget(month, year);
  const incoming = useIncoming(month, year);
  const outgoing = useOutgoing(month, year);
  const transactions = useTransactions(month, year);
  const savings = useSavings(month, year);
  const actualMap = useActualByCategory(transactions.data);

  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  const prevSavings = useSavings(prevMonth, prevYear);
  const prevTransactions = useTransactions(prevMonth, prevYear);
  const prevActualMap = useActualByCategory(prevTransactions.data);

  const totalPlanned = budget.data?.reduce((s, r) => s + Number(r.planned), 0) || 0;
  const totalActual = Object.values(actualMap).reduce((s, v) => s + v, 0);
  const totalIncoming = incoming.data?.reduce((s, r) => s + Number(r.amount), 0) || 0;
  const totalOutgoing = outgoing.data?.reduce((s, r) => s + Number(r.amount), 0) || 0;
  const remaining = totalIncoming - totalOutgoing;
  const totalVariance = budget.data?.reduce((s, r) => s + (Number(r.planned) - (actualMap[r.source] || 0)), 0) || 0;

  // Combine manual savings + auto-detected from transactions
  const manualSavingsByType: Record<string, number> = {};
  savings.data?.forEach(s => { manualSavingsByType[s.type] = (manualSavingsByType[s.type] || 0) + Number(s.amount_invested); });
  const txSavings = detectSavingsFromTransactions(transactions.data);

  // Merge: manual savings take priority, txSavings fill gaps
  const mergedSavingsByType: Record<string, number> = { ...manualSavingsByType };
  for (const [type, amount] of Object.entries(txSavings)) {
    mergedSavingsByType[type] = (mergedSavingsByType[type] || 0) + amount;
  }

  const totalSavings = Object.values(mergedSavingsByType).reduce((s, v) => s + v, 0);
  const prevTotalSavings = prevSavings.data?.reduce((s, r) => s + Number(r.amount_invested), 0) || 0;

  const overBudgetCategories = budget.data?.filter(r => (actualMap[r.source] || 0) > Number(r.planned) && Number(r.planned) > 0) || [];

  // Smart alerts
  const alerts: string[] = [];
  if (prevTotalSavings > 0 && totalSavings < prevTotalSavings) alerts.push('You saved less this month than last month.');
  overBudgetCategories.forEach(r => alerts.push(`You crossed your budget in ${r.source}.`));
  Object.entries(actualMap).forEach(([cat, amount]) => {
    const prev = prevActualMap[cat] || 0;
    if (prev > 0 && amount > prev * 1.2) {
      const pct = Math.round(((amount - prev) / prev) * 100);
      alerts.push(`Your ${cat} spending increased by ${pct}%.`);
    }
  });

  const savingsRate = totalIncoming > 0 ? (totalSavings / totalIncoming) * 100 : 0;

  const categoryData = Object.entries(actualMap).map(([name, value]) => ({ name, value }));
  const barData = budget.data?.map(r => ({ name: r.source, Planned: Number(r.planned), Actual: actualMap[r.source] || 0 })) || [];

  const savingsPieData = Object.entries(mergedSavingsByType).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }));

  const stats = [
    { label: 'Total Incoming', value: totalIncoming, icon: ArrowDownCircle, color: 'text-emerald-500' },
    { label: 'Total Outgoing', value: totalOutgoing, icon: ArrowUpCircle, color: 'text-destructive' },
    { label: 'Remaining Balance', value: remaining, icon: Wallet, color: remaining >= 0 ? 'text-emerald-500' : 'text-destructive' },
    { label: 'Total Planned', value: totalPlanned, icon: PiggyBank, color: 'text-primary' },
    { label: 'Total Spend', value: totalActual, icon: Receipt, color: 'text-amber-500' },
    { label: 'Budget Remaining', value: totalVariance, icon: TrendingDown, color: totalVariance >= 0 ? 'text-emerald-500' : 'text-destructive' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <MonthYearSelector month={month} year={year} onMonthChange={setMonth} onYearChange={setYear} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="border-0 shadow-sm bg-gradient-to-br from-card to-muted/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Icon className={`w-4 h-4 ${color}`} />
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
              <p className={`text-lg font-bold ${color}`}>{formatAmount(value)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Smart Alerts */}
      {alerts.length > 0 && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-destructive" />
              <span className="text-sm font-semibold text-destructive">Smart Alerts</span>
            </div>
            {alerts.map((a, i) => (
              <p key={i} className="text-sm text-muted-foreground">⚠️ {a}</p>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Savings Section: invested amounts by type + total + pie chart */}
      {(savingsPieData.length > 0 || totalSavings > 0) && (
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-teal-50/30 dark:to-teal-950/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <PiggyBank className="w-4 h-4 text-teal-500" />
              <span className="text-sm font-semibold text-foreground">Savings & Investments</span>
              {totalIncoming > 0 && (
                <span className={`text-xs ml-auto ${savingsRate >= 20 ? 'text-emerald-500' : 'text-amber-500'}`}>
                  Savings Rate: {savingsRate.toFixed(1)}%
                </span>
              )}
            </div>

            {/* Individual amounts */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
              {savingsPieData.map(({ name, value }) => (
                <div key={name} className="bg-muted/40 rounded-lg p-2">
                  <p className="text-xs text-muted-foreground">{name}</p>
                  <p className="text-sm font-bold text-foreground">{formatAmount(value)}</p>
                </div>
              ))}
            </div>

            {/* Total */}
            <div className="bg-teal-500/10 rounded-lg p-3 mb-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-foreground">Total Invested</span>
                <span className="text-lg font-bold text-teal-600">{formatAmount(totalSavings)}</span>
              </div>
            </div>

            {/* Pie chart */}
            {savingsPieData.length > 1 && (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={savingsPieData} cx="50%" cy="50%" outerRadius={75} dataKey="value" labelLine={false}>
                    {savingsPieData.map((_, i) => <Cell key={i} fill={SAVINGS_COLORS[i % SAVINGS_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatAmount(v)} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      )}

      {/* Financial Health - only savings rate, no expense ratio */}
      {totalIncoming > 0 && (
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-indigo-50/30 dark:to-indigo-950/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3"><Activity className="w-4 h-4 text-indigo-500" /><span className="text-sm font-semibold text-foreground">Financial Health</span></div>
            <div>
              <p className="text-xs text-muted-foreground">Savings Rate</p>
              <p className={`text-lg font-bold ${savingsRate >= 20 ? 'text-emerald-500' : 'text-amber-500'}`}>{savingsRate.toFixed(1)}%</p>
              <p className="text-xs text-muted-foreground mt-1">
                {savingsRate >= 30 ? '🌟 Excellent! You\'re saving like a pro.' : savingsRate >= 20 ? '👍 Good savings rate!' : savingsRate >= 10 ? '📈 Room to improve.' : '⚠️ Try to save more.'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {categoryData.length > 0 && (
          <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-muted/20">
            <CardContent className="p-4">
              <p className="text-sm font-semibold mb-3 text-foreground">Expense by Category</p>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" outerRadius={80} dataKey="value" labelLine={false}>
                    {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatAmount(v)} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {barData.length > 0 && (
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-muted/20">
          <CardContent className="p-4">
            <p className="text-sm font-semibold mb-3 text-foreground">Planned vs Actual</p>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={barData}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v: number) => formatAmount(v)} />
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
