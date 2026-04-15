import { useState } from 'react';
import { useSalaryBudget, useIncoming, useOutgoing, useTransactions, useActualByCategory } from '@/hooks/useBudgetData';
import { useSavings, useAllSavings } from '@/hooks/useSavings';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useMonthYear } from '@/contexts/MonthYearContext';
import { Card, CardContent } from '@/components/ui/card';
import { TrendingDown, Wallet, ArrowDownCircle, ArrowUpCircle, AlertTriangle, PiggyBank, Receipt, TrendingUp, Activity, Eye, EyeOff, Banknote, Shield, Award } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import MonthYearSelector from '@/components/MonthYearSelector';
import BuddyAI from '@/components/BuddyAI';

const COLORS = ['hsl(217, 91%, 60%)', 'hsl(152, 60%, 52%)', 'hsl(38, 92%, 50%)', 'hsl(0, 72%, 51%)', 'hsl(280, 60%, 55%)', 'hsl(180, 60%, 50%)'];
const SAVINGS_COLORS = ['hsl(217, 91%, 60%)', 'hsl(152, 60%, 52%)', 'hsl(38, 92%, 50%)', 'hsl(280, 60%, 55%)', 'hsl(0, 72%, 51%)', 'hsl(180, 60%, 50%)', 'hsl(330, 60%, 55%)'];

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
    if (savingsType) map[savingsType] = (map[savingsType] || 0) + Number(t.amount);
  }
  return map;
}

// Strip markdown formatting from text
function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/#{1,6}\s/g, '')
    .replace(/`/g, '')
    .replace(/"/g, '');
}

// Badge definitions
const BADGE_DEFINITIONS = [
  { id: 'good_budgeter', label: '🎯 Good Budgeter', desc: 'Spent within budget', check: (ctx: any) => ctx.totalVariance >= 0 && ctx.totalPlanned > 0 },
  { id: 'great_saver', label: '💰 Great Saver', desc: 'Savings rate ≥ 20%', check: (ctx: any) => ctx.savingsRate >= 20 },
  { id: 'super_saver', label: '🌟 Super Saver', desc: 'Savings rate ≥ 30%', check: (ctx: any) => ctx.savingsRate >= 30 },
  { id: 'investor', label: '📈 Smart Investor', desc: 'Has investments', check: (ctx: any) => ctx.totalSavings > 0 },
  { id: 'diversified', label: '🎨 Diversified', desc: '3+ investment types', check: (ctx: any) => ctx.savingsTypeCount >= 3 },
  { id: 'emergency_ready', label: '🛡️ Emergency Ready', desc: 'Has emergency fund', check: (ctx: any) => ctx.emergencyFund > 0 },
  { id: 'income_tracker', label: '📊 Income Tracker', desc: 'Tracks income sources', check: (ctx: any) => ctx.totalIncoming > 0 },
  { id: 'frugal', label: '🧘 Frugal Master', desc: 'Spending < 70% of income', check: (ctx: any) => ctx.totalIncoming > 0 && (ctx.totalActual / ctx.totalIncoming) < 0.7 },
];

const Dashboard = () => {
  const { month, year, setMonth, setYear } = useMonthYear();
  const { formatAmount } = useCurrency();
  const [hideAmounts, setHideAmounts] = useState(false);

  const budget = useSalaryBudget(month, year);
  const incoming = useIncoming(month, year);
  const outgoing = useOutgoing(month, year);
  const transactions = useTransactions(month, year);
  const savings = useSavings(month, year);
  const allSavings = useAllSavings();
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
  const moneyCanSpend = remaining - totalVariance;

  const manualSavingsByType: Record<string, number> = {};
  savings.data?.forEach(s => {
    if (s.type !== 'Emergency Fund') {
      manualSavingsByType[s.type] = (manualSavingsByType[s.type] || 0) + Number(s.amount_invested);
    }
  });
  const txSavings = detectSavingsFromTransactions(transactions.data);
  const mergedSavingsByType: Record<string, number> = { ...manualSavingsByType };
  for (const [type, amount] of Object.entries(txSavings)) {
    mergedSavingsByType[type] = (mergedSavingsByType[type] || 0) + amount;
  }
  const totalSavings = Object.values(mergedSavingsByType).reduce((s, v) => s + v, 0);
  const prevTotalSavings = prevSavings.data?.reduce((s, r) => s + Number(r.amount_invested), 0) || 0;

  // Emergency fund from savings
  const emergencyFund = (savings.data?.filter(s => s.type === 'Emergency Fund').reduce((s, r) => s + Number(r.amount_invested), 0) || 0)
    + (allSavings.data?.filter(s => s.type === 'Emergency Fund' && !(s.month === month && s.year === year)).reduce((s, r) => s + Number(r.amount_invested), 0) || 0);

  const overBudgetCategories = budget.data?.filter(r => (actualMap[r.source] || 0) > Number(r.planned) && Number(r.planned) > 0) || [];

  const alerts: string[] = [];
  if (prevTotalSavings > 0 && totalSavings < prevTotalSavings) alerts.push('You saved less this month than last month.');
  overBudgetCategories.forEach(r => alerts.push(`You crossed your budget in ${r.source}.`));
  Object.entries(actualMap).forEach(([cat, amount]) => {
    const prev = prevActualMap[cat] || 0;
    if (prev > 0 && amount > prev * 1.2) {
      alerts.push(`Your ${cat} spending increased by ${Math.round(((amount - prev) / prev) * 100)}%.`);
    }
  });

  // Savings rate out of total budget (planned)
  const savingsRate = totalPlanned > 0 ? (totalSavings / totalPlanned) * 100 : 0;

  const categoryData = Object.entries(actualMap).map(([name, value]) => ({ name, value }));
  const barData = budget.data?.map(r => ({ name: r.source, Planned: Number(r.planned), Spent: actualMap[r.source] || 0 })) || [];
  const savingsPieData = Object.entries(mergedSavingsByType).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }));

  // Badges
  const badgeCtx = { totalVariance, totalPlanned, savingsRate, totalSavings, savingsTypeCount: Object.keys(mergedSavingsByType).length, emergencyFund, totalIncoming, totalActual };
  const earnedBadges = BADGE_DEFINITIONS.filter(b => b.check(badgeCtx));

  const displayAmount = (val: number, canHide = false) => {
    if (canHide && hideAmounts) return '••••••';
    return formatAmount(val);
  };

  const stats = [
    { label: 'Total Incoming', value: totalIncoming, icon: ArrowDownCircle, color: 'text-emerald-500', hideable: true },
    { label: 'Total Outgoing', value: totalOutgoing, icon: ArrowUpCircle, color: 'text-destructive', hideable: true },
    { label: 'Remaining Balance', value: remaining, icon: Wallet, color: remaining >= 0 ? 'text-emerald-500' : 'text-destructive', hideable: false },
    { label: 'Total Budget', value: totalPlanned, icon: PiggyBank, color: 'text-primary', hideable: false },
    { label: 'Total Spent', value: totalActual, icon: Receipt, color: 'text-amber-500', hideable: false },
    { label: 'Budget Remaining', value: totalVariance, icon: TrendingDown, color: totalVariance >= 0 ? 'text-emerald-500' : 'text-destructive', hideable: false },
  ];

  // Financial context for AI
  const financialContext = `Income: ${formatAmount(totalIncoming)}, Outgoing: ${formatAmount(totalOutgoing)}, Remaining: ${formatAmount(remaining)}, Total Budget: ${formatAmount(totalPlanned)}, Total Spent: ${formatAmount(totalActual)}, Budget Remaining: ${formatAmount(totalVariance)}, Total Savings: ${formatAmount(totalSavings)}, Emergency Fund: ${formatAmount(emergencyFund)}, Savings Rate: ${savingsRate.toFixed(1)}%. Categories: ${Object.entries(actualMap).map(([k, v]) => `${k}: ${formatAmount(v)}`).join(', ')}. Alerts: ${alerts.join('; ') || 'None'}. Badges: ${earnedBadges.map(b => b.label).join(', ') || 'None'}.`;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setHideAmounts(!hideAmounts)} className="text-muted-foreground hover:text-foreground transition-colors p-1">
            {hideAmounts ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
          <MonthYearSelector month={month} year={year} onMonthChange={setMonth} onYearChange={setYear} />
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {stats.map(({ label, value, icon: Icon, color, hideable }) => (
          <Card key={label} className="border-0 shadow-sm bg-gradient-to-br from-card to-muted/30 transition-all duration-300 hover:shadow-md active:scale-[0.98]">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Icon className={`w-4 h-4 ${color}`} />
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
              <p className={`text-lg font-bold ${color}`}>{displayAmount(value, hideable)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Money You Can Spend + Emergency Fund */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Card className="border-0 shadow-md bg-gradient-to-br from-emerald-500/10 to-teal-500/10 dark:from-emerald-900/20 dark:to-teal-900/20 transition-all duration-300 hover:shadow-lg active:scale-[0.99]">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                <Banknote className="w-5 h-5 text-emerald-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Money You Can Spend</p>
                <p className={`text-2xl font-bold ${moneyCanSpend >= 0 ? 'text-emerald-500' : 'text-destructive'}`}>
                  {formatAmount(moneyCanSpend)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-gradient-to-br from-indigo-500/10 to-blue-500/10 dark:from-indigo-900/20 dark:to-blue-900/20 transition-all duration-300 hover:shadow-lg active:scale-[0.99]">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                <Shield className="w-5 h-5 text-indigo-500" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">Emergency Fund</p>
                  <button onClick={() => setHideAmounts(!hideAmounts)} className="text-muted-foreground hover:text-foreground transition-colors p-0.5">
                    {hideAmounts ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  </button>
                </div>
                <p className="text-2xl font-bold text-indigo-500">
                  {hideAmounts ? '••••••' : formatAmount(emergencyFund)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Smart Alerts */}
      {alerts.length > 0 && (
        <Card className="border-destructive/30 bg-destructive/5 transition-all duration-300">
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

      {/* Financial Health */}
      {totalPlanned > 0 && (
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-indigo-50/30 dark:to-indigo-950/20 transition-all duration-300 hover:shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3"><Activity className="w-4 h-4 text-indigo-500" /><span className="text-sm font-semibold text-foreground">Financial Health</span></div>
            <div>
              <p className="text-xs text-muted-foreground">Savings Rate (of Total Budget)</p>
              <p className={`text-lg font-bold ${savingsRate >= 20 ? 'text-emerald-500' : 'text-amber-500'}`}>{savingsRate.toFixed(1)}%</p>
              <p className="text-xs text-muted-foreground mt-1">
                {savingsRate >= 30 ? '🌟 Excellent! You\'re saving like a pro.' : savingsRate >= 20 ? '👍 Good savings rate!' : savingsRate >= 10 ? '📈 Room to improve.' : '⚠️ Try to save more.'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Savings & Expense charts side by side */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {savingsPieData.length > 0 && (
          <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-teal-50/30 dark:to-teal-950/20 transition-all duration-300 hover:shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <PiggyBank className="w-4 h-4 text-teal-500" />
                <span className="text-sm font-semibold text-foreground">Savings & Investments</span>
              </div>
              <div className="grid grid-cols-2 gap-1 mb-3">
                {savingsPieData.map(({ name, value }) => (
                  <div key={name} className="bg-muted/40 rounded-lg p-1.5">
                    <p className="text-[10px] text-muted-foreground">{name}</p>
                    <p className="text-xs font-bold text-foreground">{formatAmount(value)}</p>
                  </div>
                ))}
              </div>
              <div className="bg-teal-500/10 rounded-lg p-2 mb-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground">Total Invested</span>
                  <span className="text-sm font-bold text-teal-600">{formatAmount(totalSavings)}</span>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={savingsPieData} cx="50%" cy="50%" outerRadius={65} dataKey="value" labelLine={false}>
                    {savingsPieData.map((_, i) => <Cell key={i} fill={SAVINGS_COLORS[i % SAVINGS_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatAmount(v)} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {categoryData.length > 0 && (
          <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-muted/20 transition-all duration-300 hover:shadow-md">
            <CardContent className="p-4">
              <p className="text-sm font-semibold mb-3 text-foreground">Expense by Category</p>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" outerRadius={65} dataKey="value" labelLine={false}>
                    {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatAmount(v)} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Planned vs Spent */}
      {barData.length > 0 && (
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-muted/20 transition-all duration-300 hover:shadow-md">
          <CardContent className="p-4">
            <p className="text-sm font-semibold mb-3 text-foreground">Planned vs Spent</p>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={barData}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v: number) => formatAmount(v)} />
                <Bar dataKey="Planned" fill="hsl(217, 91%, 60%)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Spent" fill="hsl(152, 60%, 52%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Buddy AI */}
      <BuddyAI financialContext={financialContext} />

      {/* Badges Earned */}
      {earnedBadges.length > 0 && (
        <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-amber-50/30 dark:to-amber-950/20 transition-all duration-300 hover:shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Award className="w-4 h-4 text-amber-500" />
              <span className="text-sm font-semibold text-foreground">Badges Earned</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {earnedBadges.map(b => (
                <div key={b.id} className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 rounded-xl px-3 py-2 text-center transition-all duration-200 hover:scale-105">
                  <p className="text-sm font-bold">{b.label}</p>
                  <p className="text-[10px] text-muted-foreground">{b.desc}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Dashboard;
