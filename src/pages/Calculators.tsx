import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAllSavings } from '@/hooks/useSavings';
import { ArrowLeft, Calculator } from 'lucide-react';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function fmtINR(n: number) {
  if (!isFinite(n)) return '—';
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n));
}

function NumField({ label, value, onChange, suffix, placeholder }: { label: string; value: string; onChange: (v: string) => void; suffix?: string; placeholder?: string }) {
  return (
    <div className="space-y-1 min-w-0">
      <label className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">{label}</label>
      <div className="relative">
        <Input type="number" inputMode="decimal" value={value} onChange={e => onChange(e.target.value)} className="h-9 text-sm pr-10" placeholder={placeholder} />
        {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">{suffix}</span>}
      </div>
    </div>
  );
}

function CalcCard({ title, icon, accent, children, result, ready }: { title: string; icon: string; accent: string; children: React.ReactNode; result: { label: string; value: string }[]; ready: boolean }) {
  return (
    <Card className="border-0 shadow-sm rounded-2xl">
      <CardContent className="p-4 space-y-3">
        <p className="text-sm font-bold flex items-center gap-2"><span>{icon}</span>{title}</p>
        <div className="grid grid-cols-2 gap-2">{children}</div>
        <div className={`rounded-xl p-3 bg-gradient-to-br ${accent} space-y-1`}>
          {!ready && <p className="text-[11px] text-muted-foreground text-center py-2">Enter values to see results</p>}
          {ready && result.map(r => (
            <div key={r.label} className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">{r.label}</span>
              <span className="text-sm font-bold text-foreground">{r.value}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function SipCalc() {
  const [amt, setAmt] = useState('');
  const [rate, setRate] = useState('');
  const [years, setYears] = useState('');
  const P = Number(amt) || 0;
  const r = (Number(rate) || 0) / 100 / 12;
  const n = (Number(years) || 0) * 12;
  const ready = P > 0 && Number(rate) > 0 && n > 0;
  const fv = r === 0 ? P * n : P * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
  const invested = P * n;
  return (
    <CalcCard title="SIP Calculator" icon="📈" accent="from-emerald-500/10 to-teal-500/10" ready={ready} result={[
      { label: 'Future Value', value: fmtINR(fv) },
      { label: 'Total Invested', value: fmtINR(invested) },
      { label: 'Wealth Gained', value: fmtINR(fv - invested) },
    ]}>
      <NumField label="Monthly SIP" value={amt} onChange={setAmt} placeholder="e.g. 5000" />
      <NumField label="Return %/yr" value={rate} onChange={setRate} suffix="%" placeholder="12" />
      <NumField label="Years" value={years} onChange={setYears} suffix="yr" placeholder="10" />
    </CalcCard>
  );
}

function SwpCalc() {
  const [corpus, setCorpus] = useState('');
  const [withdraw, setWithdraw] = useState('');
  const [rate, setRate] = useState('');
  const [years, setYears] = useState('');
  const C = Number(corpus) || 0;
  const W = Number(withdraw) || 0;
  const r = (Number(rate) || 0) / 100 / 12;
  const n = (Number(years) || 0) * 12;
  const ready = C > 0 && W > 0 && Number(rate) >= 0 && n > 0;
  let monthsLasted = 0;
  if (ready) {
    let bal = C;
    for (let i = 0; i < 12 * 100; i++) {
      bal = bal * (1 + r) - W;
      if (bal <= 0) break;
      monthsLasted = i + 1;
    }
  }
  let finalBal = C;
  for (let i = 0; i < n; i++) {
    finalBal = finalBal * (1 + r) - W;
    if (finalBal < 0) { finalBal = 0; break; }
  }
  return (
    <CalcCard title="SWP Calculator" icon="💸" accent="from-rose-500/10 to-orange-500/10" ready={ready} result={[
      { label: `Balance after ${years || '?'}y`, value: fmtINR(finalBal) },
      { label: 'Total Withdrawn', value: fmtINR(W * n) },
      { label: 'Corpus Lasts', value: monthsLasted >= 12 * 100 ? '100+ yrs' : `${Math.floor(monthsLasted / 12)}y ${monthsLasted % 12}m` },
    ]}>
      <NumField label="Corpus" value={corpus} onChange={setCorpus} placeholder="1000000" />
      <NumField label="Monthly W/D" value={withdraw} onChange={setWithdraw} placeholder="10000" />
      <NumField label="Return %/yr" value={rate} onChange={setRate} suffix="%" placeholder="8" />
      <NumField label="Years" value={years} onChange={setYears} suffix="yr" placeholder="10" />
    </CalcCard>
  );
}

function LumpsumCalc() {
  const [amt, setAmt] = useState('');
  const [rate, setRate] = useState('');
  const [years, setYears] = useState('');
  const P = Number(amt) || 0;
  const r = (Number(rate) || 0) / 100;
  const n = Number(years) || 0;
  const ready = P > 0 && Number(rate) > 0 && n > 0;
  const fv = P * Math.pow(1 + r, n);
  return (
    <CalcCard title="Lump Sum Calculator" icon="💰" accent="from-indigo-500/10 to-violet-500/10" ready={ready} result={[
      { label: 'Future Value', value: fmtINR(fv) },
      { label: 'Invested', value: fmtINR(P) },
      { label: 'Wealth Gained', value: fmtINR(fv - P) },
    ]}>
      <NumField label="Amount" value={amt} onChange={setAmt} placeholder="100000" />
      <NumField label="Return %/yr" value={rate} onChange={setRate} suffix="%" placeholder="12" />
      <NumField label="Years" value={years} onChange={setYears} suffix="yr" placeholder="10" />
    </CalcCard>
  );
}

function FutureCapitalCalc() {
  const { data: allSavings } = useAllSavings();
  const currentCorpus = useMemo(
    () => (allSavings || []).filter(s => s.type !== 'Emergency Fund').reduce((s, r) => s + Number(r.amount_invested), 0),
    [allSavings],
  );
  const [corpus, setCorpus] = useState('');
  const [monthly, setMonthly] = useState('');
  const [rate, setRate] = useState('');
  const [targetMonth, setTargetMonth] = useState('');
  const [targetYear, setTargetYear] = useState('');

  const C = Number(corpus) || 0;
  const M = Number(monthly) || 0;
  const r = (Number(rate) || 0) / 100 / 12;
  const now = new Date();
  const monthsAhead = (targetMonth && targetYear)
    ? Math.max(0, (Number(targetYear) - now.getFullYear()) * 12 + (Number(targetMonth) - 1 - now.getMonth()))
    : 0;
  const ready = (C > 0 || M > 0) && Number(rate) > 0 && monthsAhead > 0;
  const fvCorpus = C * Math.pow(1 + r, monthsAhead);
  const fvSip = r === 0 ? M * monthsAhead : M * ((Math.pow(1 + r, monthsAhead) - 1) / r) * (1 + r);
  const total = fvCorpus + fvSip;
  const invested = C + M * monthsAhead;

  return (
    <Card className="border-0 shadow-sm rounded-2xl">
      <CardContent className="p-4 space-y-3">
        <p className="text-sm font-bold flex items-center gap-2"><span>🔮</span>Future Capital Calculator</p>
        <p className="text-[11px] text-muted-foreground">Your current portfolio corpus is <span className="font-semibold">{fmtINR(currentCorpus)}</span>. You can use it below or enter your own.</p>
        <div className="grid grid-cols-2 gap-2">
          <NumField label="Current Corpus" value={corpus} onChange={setCorpus} placeholder={String(Math.round(currentCorpus) || '0')} />
          <NumField label="Monthly Invest" value={monthly} onChange={setMonthly} placeholder="e.g. 10000" />
          <NumField label="Expected %/yr" value={rate} onChange={setRate} suffix="%" placeholder="12" />
          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">Target Month</label>
            <Select value={targetMonth} onValueChange={setTargetMonth}>
              <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Month" /></SelectTrigger>
              <SelectContent>{MONTHS.map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <NumField label="Target Year" value={targetYear} onChange={setTargetYear} placeholder={String(now.getFullYear() + 10)} />
        </div>
        <div className="rounded-xl p-3 bg-gradient-to-br from-violet-500/10 to-fuchsia-500/10 space-y-1">
          {!ready && <p className="text-[11px] text-muted-foreground text-center py-2">Enter values to see results</p>}
          {ready && <>
            <div className="flex items-center justify-between"><span className="text-[11px] text-muted-foreground">Projected Wealth</span><span className="text-base font-extrabold text-fuchsia-600">{fmtINR(total)}</span></div>
            <div className="flex items-center justify-between"><span className="text-[11px] text-muted-foreground">Total Invested</span><span className="text-sm font-bold">{fmtINR(invested)}</span></div>
            <div className="flex items-center justify-between"><span className="text-[11px] text-muted-foreground">Wealth Gained</span><span className="text-sm font-bold text-emerald-600">{fmtINR(total - invested)}</span></div>
            <p className="text-[10px] text-muted-foreground pt-1">{monthsAhead} months from now</p>
          </>}
        </div>
      </CardContent>
    </Card>
  );
}

// ---- India Tax Calculator (FY 2025-26 / AY 2026-27) ----
// Old regime slabs (resident individual <60):
//   0–2.5L: 0%, 2.5–5L: 5%, 5–10L: 20%, >10L: 30%. Rebate u/s 87A up to ₹12,500 if taxable ≤ 5L.
// New regime slabs (Budget 2025, FY 2025-26):
//   0–4L: 0%, 4–8L: 5%, 8–12L: 10%, 12–16L: 15%, 16–20L: 20%, 20–24L: 25%, >24L: 30%.
//   Rebate u/s 87A makes tax zero if taxable income ≤ 12L. Standard deduction ₹75,000 (salaried).
// Cess: 4% Health & Education on tax.
function computeOldTax(taxable: number) {
  let t = 0;
  const slabs = [[250000, 0], [250000, 0.05], [500000, 0.2], [Infinity, 0.3]] as const;
  let rem = Math.max(0, taxable);
  for (const [width, rate] of slabs) {
    const part = Math.min(rem, width);
    t += part * rate;
    rem -= part;
    if (rem <= 0) break;
  }
  if (taxable <= 500000) t = Math.max(0, t - 12500); // 87A
  return t;
}
function computeNewTax(taxable: number) {
  let t = 0;
  const slabs = [[400000, 0], [400000, 0.05], [400000, 0.10], [400000, 0.15], [400000, 0.20], [400000, 0.25], [Infinity, 0.30]] as const;
  let rem = Math.max(0, taxable);
  for (const [width, rate] of slabs) {
    const part = Math.min(rem, width);
    t += part * rate;
    rem -= part;
    if (rem <= 0) break;
  }
  if (taxable <= 1200000) t = 0; // 87A new regime
  return t;
}

function TaxCalc() {
  const [regime, setRegime] = useState<'new' | 'old'>('new');
  const [gross, setGross] = useState('');
  const [salaried, setSalaried] = useState<'yes' | 'no'>('yes');
  const [ded80c, setDed80c] = useState('');
  const [ded80d, setDed80d] = useState('');
  const [hra, setHra] = useState('');
  const [otherDed, setOtherDed] = useState('');

  const G = Number(gross) || 0;
  const ready = G > 0;

  let taxable = 0;
  let std = 0;
  if (regime === 'new') {
    std = salaried === 'yes' ? 75000 : 0;
    taxable = Math.max(0, G - std);
  } else {
    std = salaried === 'yes' ? 50000 : 0;
    const totalDed = std + (Number(ded80c) || 0) + (Number(ded80d) || 0) + (Number(hra) || 0) + (Number(otherDed) || 0);
    taxable = Math.max(0, G - totalDed);
  }
  const baseTax = regime === 'new' ? computeNewTax(taxable) : computeOldTax(taxable);
  const cess = baseTax * 0.04;
  const totalTax = baseTax + cess;
  const inHand = G - totalTax;
  const effective = G > 0 ? (totalTax / G) * 100 : 0;

  return (
    <Card className="border-0 shadow-sm rounded-2xl">
      <CardContent className="p-4 space-y-3">
        <p className="text-sm font-bold flex items-center gap-2"><span>🇮🇳</span>Income Tax Calculator (FY 2025-26)</p>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">Regime</label>
            <Select value={regime} onValueChange={(v: 'new' | 'old') => setRegime(v)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="new">New Regime (default)</SelectItem>
                <SelectItem value="old">Old Regime</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">Salaried?</label>
            <Select value={salaried} onValueChange={(v: 'yes' | 'no') => setSalaried(v)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="yes">Yes (Standard Ded.)</SelectItem>
                <SelectItem value="no">No</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <NumField label="Gross Annual Income" value={gross} onChange={setGross} placeholder="e.g. 1200000" />
          {regime === 'old' && <NumField label="80C (max 1.5L)" value={ded80c} onChange={setDed80c} placeholder="150000" />}
          {regime === 'old' && <NumField label="80D (Health)" value={ded80d} onChange={setDed80d} placeholder="25000" />}
          {regime === 'old' && <NumField label="HRA exempt" value={hra} onChange={setHra} placeholder="0" />}
          {regime === 'old' && <NumField label="Other Deductions" value={otherDed} onChange={setOtherDed} placeholder="0" />}
        </div>
        <div className="rounded-xl p-3 bg-gradient-to-br from-emerald-500/10 to-cyan-500/10 space-y-1">
          {!ready && <p className="text-[11px] text-muted-foreground text-center py-2">Enter gross income to see tax</p>}
          {ready && <>
            <div className="flex items-center justify-between"><span className="text-[11px] text-muted-foreground">Standard Deduction</span><span className="text-sm font-semibold">{fmtINR(std)}</span></div>
            <div className="flex items-center justify-between"><span className="text-[11px] text-muted-foreground">Taxable Income</span><span className="text-sm font-semibold">{fmtINR(taxable)}</span></div>
            <div className="flex items-center justify-between"><span className="text-[11px] text-muted-foreground">Income Tax</span><span className="text-sm font-semibold">{fmtINR(baseTax)}</span></div>
            <div className="flex items-center justify-between"><span className="text-[11px] text-muted-foreground">Health & Edu Cess (4%)</span><span className="text-sm font-semibold">{fmtINR(cess)}</span></div>
            <div className="flex items-center justify-between pt-1 border-t border-border/40"><span className="text-[11px] font-semibold">Total Tax Payable</span><span className="text-base font-extrabold text-rose-600">{fmtINR(totalTax)}</span></div>
            <div className="flex items-center justify-between"><span className="text-[11px] text-muted-foreground">In-Hand (Annual)</span><span className="text-sm font-bold text-emerald-600">{fmtINR(inHand)}</span></div>
            <div className="flex items-center justify-between"><span className="text-[11px] text-muted-foreground">Effective Rate</span><span className="text-sm font-semibold">{effective.toFixed(2)}%</span></div>
          </>}
        </div>
        <p className="text-[10px] text-muted-foreground leading-relaxed">
          New regime: 0-4L 0% · 4-8L 5% · 8-12L 10% · 12-16L 15% · 16-20L 20% · 20-24L 25% · &gt;24L 30%. Rebate u/s 87A makes tax zero up to ₹12L taxable.{' '}
          Old regime: 0-2.5L 0% · 2.5-5L 5% · 5-10L 20% · &gt;10L 30%. Rebate up to ₹12,500 if taxable ≤ ₹5L.
        </p>
      </CardContent>
    </Card>
  );
}

function LoanEmiCalc() {
  const [principal, setPrincipal] = useState('');
  const [rate, setRate] = useState('');
  const [years, setYears] = useState('');
  const P = Number(principal) || 0;
  const r = (Number(rate) || 0) / 100 / 12;
  const n = (Number(years) || 0) * 12;
  const ready = P > 0 && Number(rate) > 0 && n > 0;
  const emi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const totalPay = emi * n;
  const totalInterest = totalPay - P;

  return (
    <CalcCard title="Loan / EMI Calculator" icon="🏦" accent="from-amber-500/10 to-orange-500/10" ready={ready} result={[
      { label: 'Monthly EMI', value: fmtINR(emi) },
      { label: 'Total Interest', value: fmtINR(totalInterest) },
      { label: 'Total Payment', value: fmtINR(totalPay) },
    ]}>
      <NumField label="Loan Amount" value={principal} onChange={setPrincipal} placeholder="500000" />
      <NumField label="Interest %/yr" value={rate} onChange={setRate} suffix="%" placeholder="9" />
      <NumField label="Tenure" value={years} onChange={setYears} suffix="yr" placeholder="5" />
    </CalcCard>
  );
}

export default function CalculatorsPage() {
  const nav = useNavigate();
  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-30 bg-background/85 backdrop-blur-xl border-b border-border/40">
        <div className="max-w-md mx-auto flex items-center justify-between px-3 py-3 gap-2">
          <button onClick={() => nav(-1)} className="p-2 -ml-2 rounded-full hover:bg-muted/60 active:scale-90 transition"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="text-base font-semibold flex-1 text-center bg-gradient-to-r from-amber-500 to-rose-500 bg-clip-text text-transparent">Calculators</h1>
          <div className="w-9" />
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 py-4 space-y-3">
        <Card className="border-0 shadow-md rounded-3xl bg-gradient-to-br from-amber-500/15 via-orange-500/15 to-rose-500/15">
          <CardContent className="p-5 flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-rose-500 flex items-center justify-center shadow"><Calculator className="w-6 h-6 text-white" /></div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Financial Calculators</p>
              <p className="text-sm font-bold">Plan smarter with quick math</p>
            </div>
          </CardContent>
        </Card>

        <SipCalc />
        <SwpCalc />
        <LumpsumCalc />
        <FutureCapitalCalc />
        <TaxCalc />
        <LoanEmiCalc />
      </div>
    </div>
  );
}
