import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAllSavings, SAVINGS_TYPES } from '@/hooks/useSavings';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useMonthYear } from '@/contexts/MonthYearContext';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, Briefcase, Calculator, TrendingUp, PieChart as PieIcon, BarChart3 } from 'lucide-react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, Legend,
} from 'recharts';

const COLORS = ['hsl(217, 91%, 60%)', 'hsl(152, 60%, 52%)', 'hsl(38, 92%, 50%)', 'hsl(280, 60%, 55%)', 'hsl(0, 72%, 51%)', 'hsl(180, 60%, 50%)', 'hsl(330, 60%, 55%)', 'hsl(45, 90%, 55%)'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

type Scope = 'this' | 'all';

export default function Portfolio() {
  const nav = useNavigate();
  const { month, year, label } = useMonthYear();
  const { formatAmount } = useCurrency();
  const { data: allSavings } = useAllSavings();
  const [scope, setScope] = useState<Scope>('all');

  const nonEf = useMemo(() => (allSavings || []).filter(s => s.type !== 'Emergency Fund'), [allSavings]);
  const scoped = useMemo(() => scope === 'this' ? nonEf.filter(s => s.month === month && s.year === year) : nonEf, [nonEf, scope, month, year]);

  const total = scoped.reduce((s, r) => s + Number(r.amount_invested), 0);

  // Aggregations
  const byType: Record<string, number> = {};
  scoped.forEach(s => { byType[s.type] = (byType[s.type] || 0) + Number(s.amount_invested); });
  const byName: Record<string, number> = {};
  scoped.forEach(s => { byName[s.name] = (byName[s.name] || 0) + Number(s.amount_invested); });

  const pieByType = Object.entries(byType).filter(([, v]) => v !== 0).map(([name, value]) => ({ name, value }));
  const pieByName = Object.entries(byName).filter(([, v]) => v !== 0).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8);

  // Monthly trend (all-time view)
  const byMonth = useMemo(() => {
    const m: Record<string, { k: string; year: number; month: number; total: number }> = {};
    nonEf.forEach(s => {
      const k = `${s.year}-${String(s.month).padStart(2, '0')}`;
      if (!m[k]) m[k] = { k, year: s.year, month: s.month, total: 0 };
      m[k].total += Number(s.amount_invested);
    });
    return Object.values(m).sort((a, b) => (a.year - b.year) || (a.month - b.month));
  }, [nonEf]);

  const lineData = byMonth.map(r => ({ label: `${MONTHS[r.month - 1]} ${String(r.year).slice(-2)}`, Invested: Number(r.total.toFixed(2)) }));

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-30 bg-background/85 backdrop-blur-xl border-b border-border/40">
        <div className="max-w-md mx-auto flex items-center justify-between px-3 py-3 gap-2">
          <button onClick={() => nav(-1)} className="p-2 -ml-2 rounded-full hover:bg-muted/60 active:scale-90 transition"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="text-base font-semibold flex-1 text-center bg-gradient-to-r from-indigo-500 to-fuchsia-500 bg-clip-text text-transparent">Portfolio</h1>
          <Select value={scope} onValueChange={(v: Scope) => setScope(v)}>
            <SelectTrigger className="h-8 w-28 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="this">This Month</SelectItem>
              <SelectItem value="all">All Time</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 py-4 space-y-4">
        {/* Hero total */}
        <Card className="border-0 shadow-md rounded-3xl bg-gradient-to-br from-indigo-500/15 via-violet-500/15 to-fuchsia-500/15">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 flex items-center justify-center shadow"><Briefcase className="w-6 h-6 text-white" /></div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{scope === 'all' ? 'All-Time Invested' : `Invested in ${label}`}</p>
                <p className="text-3xl font-extrabold bg-gradient-to-r from-indigo-500 to-fuchsia-500 bg-clip-text text-transparent">{formatAmount(total)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Type cards */}
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(byType).sort((a, b) => b[1] - a[1]).map(([t, v], i) => (
            <Card key={t} className="border-0 shadow-sm rounded-2xl">
              <CardContent className="p-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                  <p className="text-[11px] text-muted-foreground">{t}</p>
                </div>
                <p className="text-base font-bold text-foreground">{formatAmount(v)}</p>
                <p className="text-[10px] text-muted-foreground">{total > 0 ? ((v / total) * 100).toFixed(1) : 0}% of total</p>
              </CardContent>
            </Card>
          ))}
          {Object.keys(byType).length === 0 && (
            <p className="col-span-2 text-xs text-muted-foreground text-center py-4">No investments {scope === 'this' ? 'this month' : 'yet'}.</p>
          )}
        </div>

        {/* Pie: by type */}
        {pieByType.length > 0 && (
          <Card className="border-0 shadow-sm rounded-2xl">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2"><PieIcon className="w-4 h-4 text-indigo-500" /><p className="text-sm font-semibold">By Type</p></div>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieByType} cx="50%" cy="50%" outerRadius={70} dataKey="value" labelLine={false}>
                    {pieByType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatAmount(v)} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Pie: by name */}
        {pieByName.length > 0 && (
          <Card className="border-0 shadow-sm rounded-2xl">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2"><PieIcon className="w-4 h-4 text-fuchsia-500" /><p className="text-sm font-semibold">Top Holdings</p></div>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieByName} cx="50%" cy="50%" outerRadius={70} dataKey="value" labelLine={false}>
                    {pieByName.map((_, i) => <Cell key={i} fill={COLORS[(i + 2) % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatAmount(v)} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Trend over months (all-time) */}
        {scope === 'all' && lineData.length > 0 && (
          <Card className="border-0 shadow-sm rounded-2xl">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2"><BarChart3 className="w-4 h-4 text-emerald-500" /><p className="text-sm font-semibold">Monthly Invested Trend</p></div>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={lineData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v: number) => formatAmount(v)} />
                  <Line type="monotone" dataKey="Invested" stroke="hsl(217, 91%, 60%)" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Past months table */}
        {scope === 'all' && byMonth.length > 0 && (
          <Card className="border-0 shadow-sm rounded-2xl overflow-hidden">
            <CardContent className="p-0">
              <div className="px-4 py-3 border-b border-border/40"><p className="text-sm font-semibold">Past Months</p></div>
              <div className="divide-y divide-border/40">
                {[...byMonth].reverse().map(m => (
                  <div key={m.k} className="flex items-center justify-between px-4 py-2.5">
                    <span className="text-sm text-foreground">{MONTHS[m.month - 1]} {m.year}</span>
                    <span className="text-sm font-semibold text-foreground">{formatAmount(m.total)}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between px-4 py-3 bg-violet-500/10 font-bold">
                  <span className="text-sm">Grand Total</span>
                  <span className="text-sm text-violet-600">{formatAmount(nonEf.reduce((s, r) => s + Number(r.amount_invested), 0))}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Bar by type */}
        {pieByType.length > 0 && (
          <Card className="border-0 shadow-sm rounded-2xl">
            <CardContent className="p-4">
              <p className="text-sm font-semibold mb-2">Invested by Type</p>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={pieByType}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v: number) => formatAmount(v)} />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {pieByType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Calculators */}
        <Calculators byType={byType} />
      </div>
    </div>
  );
}

// -------------------- Calculators --------------------

function Calculators({ byType }: { byType: Record<string, number> }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 pt-2">
        <Calculator className="w-4 h-4 text-indigo-500" />
        <h2 className="text-sm font-bold">Calculators</h2>
      </div>
      <SipCalc />
      <SwpCalc />
      <LumpsumCalc />
      <FutureCapitalCalc byType={byType} />
    </div>
  );
}

function fmtINR(n: number) { return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n)); }

function NumField({ label, value, onChange, suffix }: { label: string; value: string; onChange: (v: string) => void; suffix?: string }) {
  return (
    <div className="space-y-1">
      <label className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">{label}</label>
      <div className="relative">
        <Input type="number" inputMode="decimal" value={value} onChange={e => onChange(e.target.value)} className="h-9 text-sm pr-10" />
        {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">{suffix}</span>}
      </div>
    </div>
  );
}

function CalcCard({ title, icon, accent, children, result }: { title: string; icon: string; accent: string; children: React.ReactNode; result: { label: string; value: string; sub?: string }[] }) {
  return (
    <Card className="border-0 shadow-sm rounded-2xl">
      <CardContent className="p-4 space-y-3">
        <p className="text-sm font-bold flex items-center gap-2"><span>{icon}</span>{title}</p>
        <div className="grid grid-cols-2 gap-2">{children}</div>
        <div className={`rounded-xl p-3 bg-gradient-to-br ${accent} space-y-1`}>
          {result.map(r => (
            <div key={r.label} className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">{r.label}</span>
              <span className="text-sm font-bold text-foreground">{r.value}</span>
            </div>
          ))}
          {result[0]?.sub && <p className="text-[10px] text-muted-foreground pt-1">{result[0].sub}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

function SipCalc() {
  const [amt, setAmt] = useState('5000');
  const [rate, setRate] = useState('12');
  const [years, setYears] = useState('10');
  const P = Number(amt) || 0;
  const r = (Number(rate) || 0) / 100 / 12;
  const n = (Number(years) || 0) * 12;
  const fv = r === 0 ? P * n : P * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
  const invested = P * n;
  return (
    <CalcCard title="SIP Calculator" icon="📈" accent="from-emerald-500/10 to-teal-500/10" result={[
      { label: 'Future Value', value: fmtINR(fv) },
      { label: 'Total Invested', value: fmtINR(invested) },
      { label: 'Wealth Gained', value: fmtINR(fv - invested) },
    ]}>
      <NumField label="Monthly SIP" value={amt} onChange={setAmt} />
      <NumField label="Return %/yr" value={rate} onChange={setRate} suffix="%" />
      <NumField label="Years" value={years} onChange={setYears} suffix="yr" />
    </CalcCard>
  );
}

function SwpCalc() {
  const [corpus, setCorpus] = useState('1000000');
  const [withdraw, setWithdraw] = useState('10000');
  const [rate, setRate] = useState('8');
  const [years, setYears] = useState('10');
  const r = (Number(rate) || 0) / 100 / 12;
  const n = (Number(years) || 0) * 12;
  let bal = Number(corpus) || 0;
  const W = Number(withdraw) || 0;
  let monthsLasted = 0;
  for (let i = 0; i < 12 * 100; i++) {
    bal = bal * (1 + r) - W;
    if (bal <= 0) break;
    monthsLasted = i + 1;
  }
  // Final balance at requested years
  let finalBal = Number(corpus) || 0;
  for (let i = 0; i < n; i++) {
    finalBal = finalBal * (1 + r) - W;
    if (finalBal < 0) { finalBal = 0; break; }
  }
  return (
    <CalcCard title="SWP Calculator" icon="💸" accent="from-rose-500/10 to-orange-500/10" result={[
      { label: 'Balance after ' + years + 'y', value: fmtINR(finalBal) },
      { label: 'Total Withdrawn', value: fmtINR(W * n) },
      { label: 'Corpus Lasts', value: monthsLasted >= 12 * 100 ? '100+ yrs' : `${Math.floor(monthsLasted / 12)}y ${monthsLasted % 12}m` },
    ]}>
      <NumField label="Corpus" value={corpus} onChange={setCorpus} />
      <NumField label="Monthly W/D" value={withdraw} onChange={setWithdraw} />
      <NumField label="Return %/yr" value={rate} onChange={setRate} suffix="%" />
      <NumField label="Years" value={years} onChange={setYears} suffix="yr" />
    </CalcCard>
  );
}

function LumpsumCalc() {
  const [amt, setAmt] = useState('100000');
  const [rate, setRate] = useState('12');
  const [years, setYears] = useState('10');
  const P = Number(amt) || 0;
  const r = (Number(rate) || 0) / 100;
  const n = Number(years) || 0;
  const fv = P * Math.pow(1 + r, n);
  return (
    <CalcCard title="Lump Sum Calculator" icon="💰" accent="from-indigo-500/10 to-violet-500/10" result={[
      { label: 'Future Value', value: fmtINR(fv) },
      { label: 'Invested', value: fmtINR(P) },
      { label: 'Wealth Gained', value: fmtINR(fv - P) },
    ]}>
      <NumField label="Amount" value={amt} onChange={setAmt} />
      <NumField label="Return %/yr" value={rate} onChange={setRate} suffix="%" />
      <NumField label="Years" value={years} onChange={setYears} suffix="yr" />
    </CalcCard>
  );
}

function FutureCapitalCalc({ byType }: { byType: Record<string, number> }) {
  const { user } = useAuth();
  // Monthly investments computed from current month's savings entries
  const monthlyInvestQ = useQuery({
    queryKey: ['portfolio_monthly_invest', user?.id],
    queryFn: async () => {
      const now = new Date();
      const { data } = await supabase.from('savings').select('amount_invested, type, month, year')
        .neq('type', 'Emergency Fund')
        .eq('month', now.getMonth() + 1).eq('year', now.getFullYear());
      return (data || []).reduce((s, r) => s + Number(r.amount_invested), 0);
    },
    enabled: !!user,
  });
  const currentCorpus = Object.values(byType).reduce((s, v) => s + v, 0);
  const [monthly, setMonthly] = useState('');
  const monthlyVal = Number(monthly) || (monthlyInvestQ.data || 0);
  const [rate, setRate] = useState('12');
  const [targetMonth, setTargetMonth] = useState(String(new Date().getMonth() + 1));
  const [targetYear, setTargetYear] = useState(String(new Date().getFullYear() + 10));

  const now = new Date();
  const target = new Date(Number(targetYear), Number(targetMonth) - 1, 1);
  const monthsAhead = Math.max(0, (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth()));
  const r = (Number(rate) || 0) / 100 / 12;

  const fvCorpus = currentCorpus * Math.pow(1 + r, monthsAhead);
  const fvSip = r === 0 ? monthlyVal * monthsAhead : monthlyVal * ((Math.pow(1 + r, monthsAhead) - 1) / r) * (1 + r);
  const total = fvCorpus + fvSip;
  const invested = currentCorpus + monthlyVal * monthsAhead;

  return (
    <Card className="border-0 shadow-sm rounded-2xl">
      <CardContent className="p-4 space-y-3">
        <p className="text-sm font-bold flex items-center gap-2"><span>🔮</span>Future Capital Calculator</p>
        <p className="text-[11px] text-muted-foreground">Projects today's corpus ({fmtINR(currentCorpus)}) + monthly investments forward.</p>
        <div className="grid grid-cols-2 gap-2">
          <NumField label="Monthly Invest" value={monthly} onChange={setMonthly} suffix={monthlyInvestQ.data ? `auto ${fmtINR(monthlyInvestQ.data || 0)}` : ''} />
          <NumField label="Expected %/yr" value={rate} onChange={setRate} suffix="%" />
          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">Target Month</label>
            <Select value={targetMonth} onValueChange={setTargetMonth}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>{MONTHS.map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <NumField label="Target Year" value={targetYear} onChange={setTargetYear} />
        </div>
        <div className="rounded-xl p-3 bg-gradient-to-br from-violet-500/10 to-fuchsia-500/10 space-y-1">
          <div className="flex items-center justify-between"><span className="text-[11px] text-muted-foreground">Projected Wealth</span><span className="text-base font-extrabold text-fuchsia-600">{fmtINR(total)}</span></div>
          <div className="flex items-center justify-between"><span className="text-[11px] text-muted-foreground">Total Invested</span><span className="text-sm font-bold">{fmtINR(invested)}</span></div>
          <div className="flex items-center justify-between"><span className="text-[11px] text-muted-foreground">Wealth Gained</span><span className="text-sm font-bold text-emerald-600">{fmtINR(total - invested)}</span></div>
          <p className="text-[10px] text-muted-foreground pt-1">{monthsAhead} months from now</p>
        </div>
      </CardContent>
    </Card>
  );
}
