import { useNavigate } from 'react-router-dom';
import { useAllSavings } from '@/hooks/useSavings';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useMonthYear } from '@/contexts/MonthYearContext';
import { useBetaFeatures } from '@/contexts/BetaFeaturesContext';
import { Badge } from '@/components/ui/badge';
import { Briefcase, ChevronRight, TrendingUp, Calculator, Flame } from 'lucide-react';
import EmergencyFundCard from '@/components/EmergencyFundCard';
import ThisMonthSavedCard from '@/components/ThisMonthSavedCard';

export default function SavingsPage() {
  const nav = useNavigate();
  const { month, year, label } = useMonthYear();
  const { data: allSavings } = useAllSavings();
  const { formatAmount } = useCurrency();
  const { features } = useBetaFeatures();

  const allTimeTotal = (allSavings || [])
    .filter(s => s.type !== 'Emergency Fund')
    .reduce((s, r) => s + Number(r.amount_invested), 0);

  return (
    <div className="space-y-4 animate-float-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-500 to-emerald-400 bg-clip-text text-transparent">Savings</h1>
          <Badge variant="secondary" className="text-[10px] mt-1">{label}</Badge>
        </div>
      </div>

      {/* Portfolio big card */}
      {features.portfolio && (
        <button
          onClick={() => nav('/portfolio')}
          className="w-full text-left rounded-3xl border-0 shadow-lg p-5 bg-gradient-to-br from-indigo-500/15 via-violet-500/15 to-fuchsia-500/15 dark:from-indigo-900/30 dark:to-fuchsia-900/30 active:scale-[0.98] transition"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 flex items-center justify-center shadow-md">
                <Briefcase className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Portfolio</p>
                <p className="text-xs text-muted-foreground">All-time savings &amp; investments</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <p className="text-3xl font-extrabold bg-gradient-to-r from-indigo-500 to-fuchsia-500 bg-clip-text text-transparent">{formatAmount(allTimeTotal)}</p>
              <p className="text-[10px] text-muted-foreground mt-1">Tap to view charts &amp; breakdowns</p>
            </div>
            <TrendingUp className="w-6 h-6 text-fuchsia-500" />
          </div>
        </button>
      )}

      {/* Big Spendings card */}
      {features.bigSpendings && (
        <button
          onClick={() => nav('/big-spendings')}
          className="w-full text-left rounded-3xl border-0 shadow-lg p-5 bg-gradient-to-br from-rose-500/15 via-orange-500/15 to-amber-500/15 dark:from-rose-900/30 dark:to-amber-900/30 active:scale-[0.98] transition"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center shadow-md">
                <Flame className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Big Spendings</p>
                <p className="text-xs text-muted-foreground">Track your large one-off expenses</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </div>
        </button>
      )}

      {/* Calculators big card */}
      {features.calculators && (
        <button
          onClick={() => nav('/calculators')}
          className="w-full text-left rounded-3xl border-0 shadow-lg p-5 bg-gradient-to-br from-amber-500/15 via-orange-500/15 to-rose-500/15 dark:from-amber-900/30 dark:to-rose-900/30 active:scale-[0.98] transition"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-rose-500 flex items-center justify-center shadow-md">
                <Calculator className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Calculators</p>
                <p className="text-xs text-muted-foreground">SIP · SWP · Lump Sum · Future · Tax · Loan</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </div>
        </button>
      )}

      <ThisMonthSavedCard month={month} year={year} />

      <EmergencyFundCard month={month} year={year} />
    </div>
  );
}
