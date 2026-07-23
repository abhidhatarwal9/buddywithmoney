import { useState } from 'react';
import { Calculator as CalcIcon, X } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

const btnBase = 'h-14 rounded-2xl text-lg font-semibold active:scale-95 transition shadow-sm';

export default function FloatingCalculator() {
  const [open, setOpen] = useState(false);
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState('');

  const append = (v: string) => {
    setExpr(e => (e + v).slice(0, 40));
  };
  const clear = () => { setExpr(''); setResult(''); };
  const back = () => setExpr(e => e.slice(0, -1));
  const evaluate = () => {
    try {
      const safe = expr.replace(/[^0-9+\-*/.() %]/g, '').replace(/%/g, '/100');
      // eslint-disable-next-line no-new-func
      const val = Function(`"use strict"; return (${safe})`)();
      if (typeof val === 'number' && isFinite(val)) {
        setResult(String(Number(val.toFixed(6))));
      } else {
        setResult('Error');
      }
    } catch { setResult('Error'); }
  };

  const keys: { label: string; onClick: () => void; className?: string }[] = [
    { label: 'AC', onClick: clear, className: 'bg-rose-500/15 text-rose-500' },
    { label: '⌫', onClick: back, className: 'bg-muted' },
    { label: '%', onClick: () => append('%'), className: 'bg-muted' },
    { label: '÷', onClick: () => append('/'), className: 'bg-primary/15 text-primary' },
    { label: '7', onClick: () => append('7'), className: 'bg-card border border-border/50' },
    { label: '8', onClick: () => append('8'), className: 'bg-card border border-border/50' },
    { label: '9', onClick: () => append('9'), className: 'bg-card border border-border/50' },
    { label: '×', onClick: () => append('*'), className: 'bg-primary/15 text-primary' },
    { label: '4', onClick: () => append('4'), className: 'bg-card border border-border/50' },
    { label: '5', onClick: () => append('5'), className: 'bg-card border border-border/50' },
    { label: '6', onClick: () => append('6'), className: 'bg-card border border-border/50' },
    { label: '−', onClick: () => append('-'), className: 'bg-primary/15 text-primary' },
    { label: '1', onClick: () => append('1'), className: 'bg-card border border-border/50' },
    { label: '2', onClick: () => append('2'), className: 'bg-card border border-border/50' },
    { label: '3', onClick: () => append('3'), className: 'bg-card border border-border/50' },
    { label: '+', onClick: () => append('+'), className: 'bg-primary/15 text-primary' },
    { label: '0', onClick: () => append('0'), className: 'bg-card border border-border/50 col-span-2' },
    { label: '.', onClick: () => append('.'), className: 'bg-card border border-border/50' },
    { label: '=', onClick: evaluate, className: 'bg-primary text-primary-foreground' },
  ];

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Open calculator"
        className="fixed z-40 right-4 bottom-24 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-xl flex items-center justify-center active:scale-90 transition hover:shadow-2xl"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <CalcIcon className="w-6 h-6" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm rounded-3xl p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-muted-foreground">Calculator</p>
            <button onClick={() => setOpen(false)} className="p-1.5 rounded-full hover:bg-muted"><X className="w-4 h-4" /></button>
          </div>
          <div className="rounded-2xl bg-muted/40 p-4 mb-3 min-h-[92px] flex flex-col justify-end">
            <p className="text-right text-xs text-muted-foreground truncate">{expr || '0'}</p>
            <p className="text-right text-3xl font-bold truncate">{result || '\u00A0'}</p>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {keys.map((k, i) => (
              <button key={i} onClick={k.onClick} className={cn(btnBase, k.className)}>{k.label}</button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
