import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAllSavings } from '@/hooks/useSavings';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useMonthYear } from '@/contexts/MonthYearContext';
import { useCurrentValue } from '@/contexts/CurrentValueContext';
import { ArrowLeft, Briefcase, PieChart as PieIcon, BarChart3, Sparkles } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid,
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
  const { enabled, getSetting, setCategoryEnabled, setCategoryRate, project } = useCurrentValue();
  const val = (s: { amount_invested: number | string; month: number; year: number; type: string }) => {
    const amt = Number(s.amount_invested);
    return getSetting(s.type).on && amt >= 0 ? project(amt, s.month, s.year, s.type) : amt;
  };

  const nonEf = useMemo(() => (allSavings || []).filter(s => s.type !== 'Emergency Fund'), [allSavings]);
  const categories = useMemo(() => Array.from(new Set(nonEf.map(s => s.type))).sort(), [nonEf]);
  const anyCv = enabled || categories.some(c => getSetting(c).on);
  const heroLabel = `${scope === 'all' ? 'All-Time Invested' : `Invested in ${label}`}${anyCv ? ' · Current Value' : ''}`;
  const scoped = useMemo(() => scope === 'this' ? nonEf.filter(s => s.month === month && s.year === year) : nonEf, [nonEf, scope, month, year]);

  const total = scoped.reduce((s, r) => s + val(r), 0);

  // Aggregations
  const byType: Record<string, number> = {};
  scoped.forEach(s => { byType[s.type] = (byType[s.type] || 0) + val(s); });
  const byName: Record<string, number> = {};
  scoped.forEach(s => { byName[s.name] = (byName[s.name] || 0) + val(s); });

  const pieByType = Object.entries(byType).filter(([, v]) => v !== 0).map(([name, value]) => ({ name, value }));
  const pieByName = Object.entries(byName).filter(([, v]) => v !== 0).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8);

  // Monthly trend (all-time view)
  const byMonth = useMemo(() => {
    const m: Record<string, { k: string; year: number; month: number; total: number }> = {};
    nonEf.forEach(s => {
      const k = `${s.year}-${String(s.month).padStart(2, '0')}`;
      if (!m[k]) m[k] = { k, year: s.year, month: s.month, total: 0 };
      m[k].total += val(s);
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
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{heroLabel}</p>
                <p className="text-3xl font-extrabold bg-gradient-to-r from-indigo-500 to-fuchsia-500 bg-clip-text text-transparent">{formatAmount(total)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Current Value per category */}
        {categories.length > 0 && (
          <Card className="border-0 shadow-sm rounded-2xl">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1"><Sparkles className="w-4 h-4 text-fuchsia-500" /><p className="text-sm font-semibold">Current Value</p></div>
              <p className="text-[10px] text-muted-foreground mb-2">Grow each category to today at its own return rate</p>
              <div className="space-y-2.5">
                {categories.map(c => {
                  const st = getSetting(c);
                  return (
                    <div key={c}>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-foreground flex-1 min-w-0 truncate">{c}</span>
                        <Switch checked={st.on} onCheckedChange={v => setCategoryEnabled(c, v)} aria-label={`Toggle current value for ${c}`} />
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
            </CardContent>
          </Card>
        )}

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
                  <span className="text-sm text-violet-600">{formatAmount(nonEf.reduce((s, r) => s + val(r), 0))}</span>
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
      </div>
    </div>
  );
}

