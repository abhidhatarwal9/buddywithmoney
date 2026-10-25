import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAllSavings } from '@/hooks/useSavings';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useMonthYear } from '@/contexts/MonthYearContext';
import { useBetaFeatures } from '@/contexts/BetaFeaturesContext';
import { useCurrentValue } from '@/contexts/CurrentValueContext';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Briefcase, ChevronRight, TrendingUp, Calculator, Flame, Sparkles } from 'lucide-react';
import EmergencyFundCard from '@/components/EmergencyFundCard';
import ThisMonthSavedCard from '@/components/ThisMonthSavedCard';

export default function SavingsPage() {
  const nav = useNavigate();
  const { month, year, label } = useMonthYear();
  const { data: allSavings } = useAllSavings();
  const { formatAmount } = useCurrency();
  const { features } = useBetaFeatures();
  const { enabled, rate, setEnabled, setRate, getSetting, setCategoryEnabled, setCategoryRate, project } = useCurrentValue();

  const categories = useMemo(() => {
    const set = new Set<string>();
    (allSavings || []).forEach(s => { if (s.type !== 'Emergency Fund') set.add(s.type); });
    return Array.from(set).sort();
  }, [allSavings]);

  const allTimeTotal = (allSavings || [])
    .filter(s => s.type !== 'Emergency Fund')
    .reduce((s, r) => {
      const amt = Number(r.amount_invested);
      return s + (getSetting(r.type).on && amt >= 0 ? project(amt, r.month, r.year, r.type) : amt);
    }, 0);

  const anyCv = enabled || categories.some(c => getSetting(c).on);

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
              <p className="text-[10px] text-muted-foreground mt-1">{anyCv ? 'Current value · tap for charts & breakdowns' : 'Tap to view charts & breakdowns'}</p>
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

      {/* Current Value toggle */}
      <div className="rounded-2xl bg-card border border-border/40 p-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-fuchsia-500/15 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-fuchsia-500" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-foreground">Current Value</p>
            <p className="text-[11px] text-muted-foreground">Show savings grown to today at your return rate</p>
          </div>
          <Switch checked={enabled} onCheckedChange={setEnabled} aria-label="Toggle current value" />
        </div>
        {enabled && (
          <div className="mt-3 flex items-center gap-2">
            <Input
              type="number"
              inputMode="decimal"
              min={0}
              value={rate}
              onChange={e => setRate(Math.max(0, Number(e.target.value) || 0))}
              className="h-10 w-24 rounded-xl text-center"
              aria-label="Annual return rate percent"
            />
            <span className="text-xs text-muted-foreground">% per year, compounded monthly</span>
          </div>
        )}
        {categories.length > 0 && (
          <div className="mt-4 pt-3 border-t border-border/40">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Per category</p>
            <div className="space-y-2.5">
              {categories.map(c => {
                const st = getSetting(c);
                return (
                  <div key={c}>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-foreground flex-1 min-w-0 truncate">{c}</span>
                      <Switch checked={st.on} onCheckedChange={v => setCategoryEnabled(c, v)} aria-label={`Toggle current value for ${c}`} className="scale-90" />
                    </div>
                    {st.on && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <Input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          value={st.rate}
                          onChange={e => setCategoryRate(c, Math.max(0, Number(e.target.value) || 0))}
                          className="h-8 w-20 rounded-lg text-center text-xs"
                          aria-label={`Annual return rate percent for ${c}`}
                        />
                        <span className="text-[10px] text-muted-foreground">% per year for {c}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <ThisMonthSavedCard month={month} year={year} />

      <EmergencyFundCard month={month} year={year} />
    </div>
  );
}
