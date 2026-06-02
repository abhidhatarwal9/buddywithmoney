import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAllSavings } from '@/hooks/useSavings';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useMonthYear } from '@/contexts/MonthYearContext';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp } from 'lucide-react';
import EmergencyFundCard from '@/components/EmergencyFundCard';
import ThisMonthSavedCard from '@/components/ThisMonthSavedCard';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function SavingsPage() {
  const nav = useNavigate();
  const { month, year, label } = useMonthYear();
  const { data: allSavings } = useAllSavings();
  const { formatAmount } = useCurrency();

  const allTimeTotal = (allSavings || [])
    .filter(s => s.type !== 'Emergency Fund')
    .reduce((s, r) => s + Number(r.amount_invested), 0);

  const byMonth = useMemo(() => {
    const map: Record<string, { year: number; month: number; total: number }> = {};
    (allSavings || []).filter(s => s.type !== 'Emergency Fund').forEach(s => {
      const k = `${s.year}-${String(s.month).padStart(2, '0')}`;
      if (!map[k]) map[k] = { year: s.year, month: s.month, total: 0 };
      map[k].total += Number(s.amount_invested);
    });
    return Object.entries(map).map(([k, v]) => ({ k, ...v })).sort((a, b) => (b.year - a.year) || (b.month - a.month));
  }, [allSavings]);

  return (
    <div className="space-y-4 animate-float-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-500 to-emerald-400 bg-clip-text text-transparent">Savings</h1>
          <Badge variant="secondary" className="text-[10px] mt-1">{label}</Badge>
        </div>
        <button onClick={() => nav('/savings/all-time')}
          className="rounded-2xl bg-gradient-to-br from-card to-blue-500/10 border border-border/40 px-3 py-2 text-left active:scale-95 transition">
          <div className="flex items-center gap-1.5"><TrendingUp className="w-3.5 h-3.5 text-blue-500" /><span className="text-[10px] text-muted-foreground">All Time</span></div>
          <p className="text-sm font-bold text-blue-600">{formatAmount(allTimeTotal)}</p>
        </button>
      </div>

      <ThisMonthSavedCard month={month} year={year} />

      <EmergencyFundCard month={month} year={year} />

      <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-violet-500/5 rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          <div className="px-4 py-3 border-b border-border/40">
            <h2 className="text-sm font-bold text-foreground">Past Months Savings</h2>
          </div>
          {byMonth.length === 0 ? (
            <p className="p-6 text-center text-muted-foreground text-sm">No savings yet.</p>
          ) : (
            <div className="divide-y divide-border/40">
              {byMonth.map(m => (
                <div key={m.k} className={`flex items-center justify-between px-4 py-3 ${m.year === year && m.month === month ? 'bg-primary/5' : ''}`}>
                  <span className="text-sm text-foreground">{MONTHS[m.month - 1]} {m.year}</span>
                  <span className="text-sm font-semibold text-foreground">{formatAmount(m.total)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between px-4 py-3 bg-violet-500/10 font-bold">
                <span className="text-sm text-foreground">Grand Total</span>
                <span className="text-sm text-violet-600">{formatAmount(allTimeTotal)}</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
