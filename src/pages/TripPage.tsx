import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import DetailPageShell from '@/components/DetailPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import DatePickerField from '@/components/DatePickerField';
import { Plus, Trash2, FileDown, CheckCheck } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export type TripExpense = { id: string; payer: string; amount: number; date: string; note: string; mode: 'equal' | 'custom'; shares?: Record<string, number> };
export type Trip = { id: string; name: string; participants: string[]; expenses: TripExpense[]; settledPairs?: string[]; createdAt: string };

const KEY = (uid: string) => `bwm_trips_${uid}`;
function loadTrips(uid: string): Trip[] { try { return JSON.parse(localStorage.getItem(KEY(uid)) || '[]'); } catch { return []; } }
function saveTrips(uid: string, t: Trip[]) { localStorage.setItem(KEY(uid), JSON.stringify(t)); }

function computeNet(trip: Trip): { from: string; to: string; amount: number }[] {
  const bal: Record<string, number> = {};
  trip.participants.forEach(p => bal[p] = 0);
  for (const e of trip.expenses) {
    bal[e.payer] = (bal[e.payer] || 0) + e.amount;
    if (e.mode === 'custom' && e.shares) {
      for (const [k, v] of Object.entries(e.shares)) bal[k] = (bal[k] || 0) - v;
    } else {
      const each = e.amount / trip.participants.length;
      trip.participants.forEach(p => bal[p] = (bal[p] || 0) - each);
    }
  }
  const creditors = Object.entries(bal).filter(([, v]) => v > 0.0001).map(([k, v]) => ({ k, v }));
  const debtors = Object.entries(bal).filter(([, v]) => v < -0.0001).map(([k, v]) => ({ k, v: -v }));
  const settle: { from: string; to: string; amount: number }[] = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].v, creditors[j].v);
    settle.push({ from: debtors[i].k, to: creditors[j].k, amount: Number(pay.toFixed(3)) });
    debtors[i].v -= pay; creditors[j].v -= pay;
    if (debtors[i].v < 0.0001) i++;
    if (creditors[j].v < 0.0001) j++;
  }
  const settled = new Set(trip.settledPairs || []);
  return settle.filter(s => !settled.has(`${s.from}>${s.to}`));
}

export default function TripPage() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const { user } = useAuth();
  const { formatAmount, currency } = useCurrency();
  const uid = user?.id || 'anon';

  const [trips, setTrips] = useState<Trip[]>(() => loadTrips(uid));
  useEffect(() => { saveTrips(uid, trips); }, [uid, trips]);

  const trip = trips.find(t => t.id === id);
  const today = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState({ payer: '', amount: '', date: today, note: '', mode: 'equal' as 'equal'|'custom', shares: {} as Record<string, string> });

  useEffect(() => { if (trip && !form.payer && trip.participants[0]) setForm(f => ({ ...f, payer: trip.participants[0] })); /* eslint-disable-line */ }, [trip]);

  if (!trip) return <DetailPageShell title="Trip" closeTo="/splits"><p className="text-sm text-muted-foreground text-center py-8">Trip not found</p></DetailPageShell>;

  const update = (next: Trip) => setTrips(prev => prev.map(t => t.id === next.id ? next : t));

  const addExpense = () => {
    if (!form.payer || !Number(form.amount)) return;
    let shares: Record<string, number> | undefined;
    if (form.mode === 'custom') {
      shares = {};
      trip.participants.forEach(p => { shares![p] = Number(form.shares[p] || 0); });
    }
    const e: TripExpense = { id: crypto.randomUUID(), payer: form.payer, amount: Number(Number(form.amount).toFixed(3)), date: form.date, note: form.note, mode: form.mode, shares };
    update({ ...trip, expenses: [e, ...trip.expenses] });
    setForm(f => ({ ...f, amount: '', note: '', shares: {} }));
  };

  const removeExpense = (eid: string) => update({ ...trip, expenses: trip.expenses.filter(e => e.id !== eid) });

  const total = trip.expenses.reduce((s, e) => s + e.amount, 0);
  const net = computeNet(trip);

  const settlePair = (from: string, to: string) => {
    const key = `${from}>${to}`;
    update({ ...trip, settledPairs: [...(trip.settledPairs || []), key] });
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16); doc.text(`Trip: ${trip.name}`, 14, 16);
    doc.setFontSize(10); doc.text(`Participants: ${trip.participants.join(', ')}`, 14, 24);
    doc.text(`Total: ${currency.symbol}${total.toFixed(3)}`, 14, 30);
    autoTable(doc, {
      startY: 36,
      head: [['Date', 'Payer', 'Amount', 'Mode', 'Note']],
      body: trip.expenses.map(e => [e.date, e.payer, `${currency.symbol}${e.amount.toFixed(3)}`, e.mode, e.note || '']),
      styles: { fontSize: 9 },
    });
    const startY = (doc as any).lastAutoTable.finalY + 8;
    doc.setFontSize(12); doc.text('Net Settlements', 14, startY);
    autoTable(doc, {
      startY: startY + 4,
      head: [['From', 'To', 'Amount']],
      body: net.map(s => [s.from, s.to, `${currency.symbol}${s.amount.toFixed(3)}`]),
      styles: { fontSize: 9 },
    });
    doc.save(`${trip.name.replace(/\s+/g, '_')}.pdf`);
  };

  return (
    <DetailPageShell title={trip.name} closeTo="/splits" rightSlot={
      <button onClick={exportPDF} className="p-2 rounded-full bg-rose-500 text-white hover:bg-rose-600 active:scale-90 shadow-md" aria-label="Export PDF"><FileDown className="w-4 h-4" /></button>
    }>
      <div className="space-y-3">
        <Card className="border-0 shadow-sm rounded-2xl bg-gradient-to-br from-cyan-500/15 to-blue-500/15">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase font-bold text-muted-foreground">Total Spent</p>
                <p className="text-xl font-extrabold">{formatAmount(total)}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase font-bold text-muted-foreground">Per Person</p>
                <p className="text-lg font-bold">{formatAmount(total / Math.max(1, trip.participants.length))}</p>
              </div>
            </div>
            <p className="text-[10px] mt-2 text-muted-foreground">{trip.participants.join(' · ')}</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm rounded-2xl">
          <CardContent className="p-3 space-y-2">
            <Select value={form.payer} onValueChange={v => setForm(f => ({ ...f, payer: v }))}>
              <SelectTrigger className="h-10 text-sm"><SelectValue placeholder="Payer" /></SelectTrigger>
              <SelectContent>{trip.participants.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
            <Input type="number" inputMode="decimal" step="0.001" placeholder="Amount" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} className="h-10 text-sm" />
            <DatePickerField value={form.date} onChange={v => setForm(f => ({ ...f, date: v }))} className="h-10 text-sm" />
            <Input placeholder="Note (optional)" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} className="h-10 text-sm" />
            <Select value={form.mode} onValueChange={(v: 'equal'|'custom') => setForm(f => ({ ...f, mode: v }))}>
              <SelectTrigger className="h-10 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="equal">Split Equally</SelectItem>
                <SelectItem value="custom">Custom Shares</SelectItem>
              </SelectContent>
            </Select>
            {form.mode === 'custom' && (
              <div className="grid grid-cols-2 gap-2">
                {trip.participants.map(p => (
                  <Input key={p} type="number" inputMode="decimal" placeholder={p} value={form.shares[p] || ''} onChange={e => setForm(f => ({ ...f, shares: { ...f.shares, [p]: e.target.value } }))} className="h-9 text-xs" />
                ))}
              </div>
            )}
            <Button onClick={addExpense} className="w-full h-10 rounded-xl gap-2"><Plus className="w-4 h-4" /> Add Expense</Button>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm rounded-2xl">
          <CardContent className="p-0 divide-y divide-border/40">
            <div className="px-3 py-2 bg-muted/30"><p className="text-xs font-bold uppercase">Expenses Ledger</p></div>
            {trip.expenses.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No expenses yet</p>}
            {trip.expenses.map(e => (
              <div key={e.id} className="px-3 py-2 flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{e.payer} <span className="text-muted-foreground font-normal">paid</span> {e.note && `· ${e.note}`}</p>
                  <p className="text-[10px] text-muted-foreground">{e.date} · {e.mode}</p>
                </div>
                <p className="text-sm font-bold">{formatAmount(e.amount)}</p>
                <button onClick={() => removeExpense(e.id)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm rounded-2xl">
          <CardContent className="p-0 divide-y divide-border/40">
            <div className="px-3 py-2 bg-muted/30"><p className="text-xs font-bold uppercase">Net Settlements</p></div>
            {net.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">All settled</p>}
            {net.map((s, i) => (
              <div key={i} className="px-3 py-2 flex items-center gap-2">
                <p className="flex-1 text-sm"><span className="font-semibold text-rose-600">{s.from}</span> → <span className="font-semibold text-emerald-600">{s.to}</span></p>
                <p className="text-sm font-bold">{formatAmount(s.amount)}</p>
                <Button size="sm" variant="outline" className="h-7 rounded-lg text-xs gap-1" onClick={() => settlePair(s.from, s.to)}><CheckCheck className="w-3 h-3" /> Settle</Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </DetailPageShell>
  );
}
